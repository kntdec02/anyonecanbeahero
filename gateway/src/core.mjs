import { pagePath, diaryState, planEntry, fingerprintInput, cleanPath } from './memory.mjs';

const INDEX = '.ai-cache/diary/index.json', MAP = '.ai-cache/MAP.md', META = '.ai-cache/MAP.meta.json';
const SHA = /^[a-f0-9]{40}$/i, REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (status, message) => { throw new HttpError(status, message); };
const response = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: {'content-type':'application/json; charset=utf-8','cache-control':'no-store',
  'access-control-allow-origin':'*','access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, OPTIONS'}
});
const enc = new TextEncoder();
function equal(a,b) {
  const x=enc.encode(a||''), y=enc.encode(b||''); if(!x.length||x.length!==y.length)return false;
  let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return d===0;
}
const digest = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
const pathURL = path => path.split('/').map(encodeURIComponent).join('/');
function safePath(value){try{return cleanPath(value)}catch{fail(400,'Invalid repository path');}}
function repoName(value){if(typeof value!=='string'||!REPO.test(value)||value.split('/').some(p=>p==='.'||p==='..'))fail(400,'Use exact owner/repository identity');return value.toLowerCase();}
function brainName(env){return repoName((env.GITHUB_OWNER||'kntdec02')+'/'+(env.GITHUB_REPO||'anyonecanbeahero'));}
function scope(env,name) {
  const brain=brainName(env), repo=repoName(name||brain);
  const allowed=new Set([brain,...String(env.BRAIN_ALLOWED_REPOS||'').split(',').map(x=>x.trim()).filter(Boolean).map(repoName)]);
  if(!allowed.has(repo))fail(403,'Repository is not allowlisted');
  if(!env.GITHUB_TOKEN)fail(500,'Missing GITHUB_TOKEN');
  return {repo,brain,token:env.GITHUB_TOKEN,branch:repo===brain?(env.GITHUB_BRANCH||'main'):null};
}
async function gh(cfg,path='',method='GET',body) {
  const r=await fetch('https://api.github.com/repos/'+cfg.repo+path,{method,headers:{
    authorization:'Bearer '+cfg.token,accept:'application/vnd.github+json','user-agent':'brain-gateway/2.0',
    'x-github-api-version':'2022-11-28','content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  if(!r.ok){if(r.status===404&&method==='GET')return null;
    fail(r.status===401||r.status===403?403:r.status===409||r.status===422?409:502,'GitHub '+method+' failed ('+r.status+')');}
  return r.json();
}
async function target(env,name){
  const cfg=scope(env,name);
  if(!cfg.branch){const info=await gh(cfg);if(!info?.default_branch)fail(404,'Repository unavailable');cfg.branch=info.default_branch;}
  return cfg;
}
async function snapshot(cfg,commit) {
  if(!commit){
    const ref=await gh(cfg,'/git/ref/heads/'+pathURL(cfg.branch));
    commit=ref?.object?.sha;if(!SHA.test(commit||''))fail(404,'Branch unavailable');
  }
  if(typeof commit!=='string'||!SHA.test(commit))fail(400,'Invalid source commit SHA');
  const c=await gh(cfg,'/git/commits/'+commit);
  if(!c?.tree?.sha)fail(404,'Commit unavailable');
  const t=await gh(cfg,'/git/trees/'+c.tree.sha+'?recursive=1');
  if(!t||t.truncated||!Array.isArray(t.tree))fail(502,'Incomplete repository tree; cannot verify');
  return {commit,treeSha:c.tree.sha,tree:t.tree,fingerprint:await digest(fingerprintInput(t.tree))};
}
async function read(cfg,snap,path) {
  path=safePath(path);
  const item=snap.tree.find(x=>x.path===path);
  if(!item)return null;
  if(item.type!=='blob'||!['100644','100755'].includes(item.mode))fail(400,'Only regular files may be read');
  const f=await gh(cfg,'/contents/'+pathURL(path)+'?ref='+snap.commit);
  if(!f||f.sha!==item.sha||f.encoding!=='base64'||typeof f.content!=='string')fail(502,'File provenance or encoding could not be verified');
  const bytes=Uint8Array.from(atob(f.content.replace(/\s/g,'')),c=>c.charCodeAt(0));
  return {path,sha:f.sha,content:new TextDecoder('utf-8',{fatal:true}).decode(bytes),repo:cfg.repo,commit:snap.commit};
}
async function atomic(cfg,snap,changes,message) {
  const tree=await gh(cfg,'/git/trees','POST',{base_tree:snap.treeSha,tree:Object.entries(changes).map(([path,content])=>({path,mode:'100644',type:'blob',content}))});
  const commit=await gh(cfg,'/git/commits','POST',{message,tree:tree.sha,parents:[snap.commit]});
  // Never force: concurrent branch updates reject the commit instead of losing work.
  await gh(cfg,'/git/refs/heads/'+pathURL(cfg.branch),'PATCH',{sha:commit.sha,force:false});
  return commit.sha;
}
function parseJSON(text,description){try{return JSON.parse(text)}catch{fail(409,'Invalid '+description);}}
async function diary(cfg,snap) {
  const f=await read(cfg,snap,INDEX);
  const index=f?parseJSON(f.content,'diary index'):{version:1,entries:{}};
  let state;try{state=diaryState(index)}catch{fail(409,'Invalid diary index; repair before writing');}
  const actual=snap.tree.filter(x=>/^\.ai-cache\/diary\/\d{4}\.md$/.test(x.path)).map(x=>x.path).sort();
  const expected=Array.from({length:state.last},(_,i)=>pagePath(i+1));
  if(JSON.stringify(actual)!==JSON.stringify(expected))fail(409,'Diary index and pages disagree; repair before writing');
  return {index,state};
}
async function recent(cfg,snap) {
  const {state}=await diary(cfg,snap);
  const pages=[];
  for(let p=state.last;p>Math.max(0,state.last-2);p--)pages.push(await read(cfg,snap,pagePath(p)));
  return {page_count:state.last,pages};
}
function field(value,name,required=false,max=16000){
  if(value===undefined&&!required)return '';
  if(typeof value!=='string'||value.length>max||(required&&!value.trim()))fail(400,'Invalid '+name);
  return value.trim();
}
function normalizeEntry(body,repo){
  const date=field(body.date,'date',true,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)fail(400,'Invalid date');
  const slug=field(body.slug,'slug',true,80);
  if(!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(slug))fail(400,'Use a stable lowercase slug');
  const list=(v,n)=>{if(v===undefined)return [];if(!Array.isArray(v)||v.length>30)fail(400,'Invalid '+n);return v.map(x=>field(x,n,true,1000));};
  return {id:date+'_'+slug,date,slug,project:repo,title:field(body.title,'title',true,200),outcome:field(body.outcome,'outcome',true,200),
    goal:field(body.goal,'goal',true),what_happened:field(body.what_happened,'what_happened',true),
    decisions:field(body.decisions,'decisions'),open_loops:field(body.open_loops,'open_loops'),errors:field(body.errors,'errors'),
    context_loaded:list(body.context_loaded,'context_loaded'),promotions:list(body.promotions,'promotions')};
}
function markdown(e){
  return '\n## '+e.date+' — '+e.title.replace(/[\r\n]/g,' ')+'\n\n'
    +'Entry ID: '+e.id+'\n\nOutcome: '+e.outcome+'\n\n### Goal\n'+e.goal+'\n\n### What happened\n'+e.what_happened+
    '\n\n### Decisions\n'+(e.decisions||'-')+'\n\n### Errors\n'+(e.errors||'-')+'\n\n### Open loops\n'+(e.open_loops||'-')+
    '\n\n### Context loaded\n'+(e.context_loaded.join('\n')||'-')+'\n\n### Knowledge candidates\n'+(e.promotions.join('\n')||'-')+'\n';
}
function expected(body,file){
  if(!Object.hasOwn(body,'expected_sha')||!(body.expected_sha===null||(typeof body.expected_sha==='string'&&SHA.test(body.expected_sha))))fail(400,'expected_sha is required: null for create, current blob SHA for update');
  if((file?.sha||null)!==body.expected_sha)fail(409,'File changed since retrieval; read again');
}
function getProject(p){if(!p)fail(400,'project must be an explicit owner/repository');return repoName(p);}
async function getCache(cfg,snap){
  const [map,meta,history]=await Promise.all([read(cfg,snap,MAP),read(cfg,snap,META),recent(cfg,snap)]);
  const m=meta?parseJSON(meta.content,'cache metadata'):null;
  const exists=!!map&&!!m;
  const valid=exists&&m.version===1&&m.repository===cfg.repo&&m.fingerprint===snap.fingerprint&&m.map_digest===await digest(map.content)&&SHA.test(m.source_commit||'')&&Array.isArray(m.evidence_paths)&&m.evidence_paths.length>0&&m.evidence_paths.every(p=>!p.startsWith('.ai-cache/')&&snap.tree.some(x=>x.path===p&&x.type==='blob'&&['100644','100755'].includes(x.mode)));
  return {found:!!map,project:cfg.repo,map:map?.content||'',map_sha:map?.sha||null,metadata:m,diary:history,
    provenance:{repository:cfg.repo,branch:cfg.branch,commit:snap.commit,fingerprint:snap.fingerprint},
    retrieval:{status:valid?'fresh':map?'stale':'missing',verified:!!valid,missing_context:valid?[]:[map?'Refresh and verify cache against current source':'Build a source-grounded cache'],semantic_claims_verified:false}};
}
export async function handleRequest(request,env) {
  if(request.method==='OPTIONS')return response({ok:true});
  const url=new URL(request.url), route=url.pathname, method=request.method;
  if(route==='/health')return response({ok:true,service:'anyonecanbeahero-brain-gateway',version:2});
  if(!env.GATEWAY_API_KEY)return response({error:'Missing GATEWAY_API_KEY'},500);
  if(!equal(request.headers.get('authorization')||'','Bearer '+env.GATEWAY_API_KEY))return response({error:'Unauthorized'},401);
  try {
    let body={};
    if(method==='POST'){try{body=await request.json()}catch{fail(400,'Invalid JSON request')};if(!body||typeof body!=='object'||Array.isArray(body))fail(400,'Expected JSON object');}
    const brain=brainName(env);
    if(method==='GET'&&route==='/boot'){
      const cfg=await target(env,brain),s=await snapshot(cfg);
      const [boot,index,timeline]=await Promise.all(['BOOT.md','INDEX.md','diary/TIMELINE.md'].map(p=>read(cfg,s,p)));
      if(!boot||!index)fail(409,'Brain boot files missing');
      const project=await target(env,url.searchParams.get('project')||brain),ps=project.repo===brain?s:await snapshot(project);
      const history=await recent(project,ps);
      return response({boot:boot.content,index:index.content,timeline_recent:history.pages.map(p=>p.content).join('\n\n'),
        diary:history,project:project.repo,legacy_timeline_pointer:project.repo===brain?timeline?.content||'':undefined,
        provenance:{brain_commit:s.commit,project_commit:ps.commit},retrieval:{status:'loaded',missing_context:history.pages.length?[]:['No repository-local diary entries yet']}});
    }
    if(method==='GET'&&(route==='/note'||route==='/tree')){
      const cfg=await target(env,url.searchParams.get('project')||brain),s=await snapshot(cfg);
      if(route==='/note'){
        const path=safePath(url.searchParams.get('path'));
        if(cfg.repo!==brain&&!path.startsWith('.ai-cache/'))fail(403,'External reads restricted to .ai-cache/');
        const f=await read(cfg,s,path);if(!f)fail(404,'File not found');
        return response(f);
      }
      const prefix=url.searchParams.get('prefix')||(cfg.repo===brain?'':'.ai-cache/');
      if(prefix)safePath(prefix.replace(/\/$/,''));
      if(cfg.repo!==brain&&prefix!=='.ai-cache'&&!prefix.startsWith('.ai-cache/'))fail(403,'External tree restricted to .ai-cache/');
      const files=s.tree.filter(x=>x.type==='blob'&&(!prefix||x.path===prefix||x.path.startsWith(prefix.endsWith('/')?prefix:prefix+'/'))).map(x=>x.path);
      return response({prefix,files,count:files.length,repo:cfg.repo,commit:s.commit});
    }
    if(method==='POST'&&route==='/diary'){
      const cfg=await target(env,getProject(body.project)),entry=normalizeEntry(body,cfg.repo),hash=await digest(JSON.stringify(entry));
      for(let attempt=0;attempt<3;attempt++){
        const s=await snapshot(cfg),{index}=await diary(cfg,s);
        const plan=planEntry(index,entry.id,hash),path=pagePath(plan.page);
        if(plan.conflict)fail(409,'Entry ID already exists with different content');
        if(plan.duplicate)return response({ok:true,duplicate:true,project:cfg.repo,entry_id:entry.id,page:path,commit:s.commit});
        const old=await read(cfg,s,path);
        const content=(old?.content||('# Diary page '+plan.page+'\n\nRepository: '+cfg.repo+'\n'))+markdown(entry);
        try{
          const commit=await atomic(cfg,s,{[path]:content,[INDEX]:JSON.stringify(plan.index,null,2)+'\n'},'diary: '+entry.id);
          return response({ok:true,duplicate:false,project:cfg.repo,entry_id:entry.id,page:path,commit});
        }catch(e){if(e.status!==409||attempt===2)throw e;}
      }
    }
    if(route==='/cache'&&(method==='GET'||method==='POST')){
      const cfg=await target(env,getProject(method==='GET'?url.searchParams.get('project'):body.project)),s=await snapshot(cfg);
      if(method==='GET')return response(await getCache(cfg,s));
      const content=field(body.map_content,'map_content',true,60000);
      if(content.split('\n').length>250)fail(400,'Keep maps at or below 250 lines');
      if(typeof body.source_commit!=='string'||!SHA.test(body.source_commit))fail(400,'source_commit must be a verified commit SHA');
      if(!Array.isArray(body.evidence_paths)||!body.evidence_paths.length||body.evidence_paths.length>100)fail(400,'Provide 1–100 observed evidence paths');
      const evidence=[...new Set(body.evidence_paths.map(safePath))].sort();
      const source=body.source_commit===s.commit?s:await snapshot(cfg,body.source_commit);
      if(source.fingerprint!==s.fingerprint)fail(409,'Source changed; refresh the map from current source');
      for(const p of evidence)if(p.startsWith('.ai-cache/')||!source.tree.some(x=>x.path===p&&x.type==='blob'&&['100644','100755'].includes(x.mode)))fail(400,'Unverified evidence path: '+p);
      expected(body,await read(cfg,s,MAP));
      const metadata={version:1,repository:cfg.repo,source_commit:source.commit,fingerprint:source.fingerprint,evidence_paths:evidence,map_digest:await digest(content)};
      const commit=await atomic(cfg,s,{[MAP]:content,[META]:JSON.stringify(metadata,null,2)+'\n'},'cache: refresh navigation map');
      return response({ok:true,project:cfg.repo,commit,metadata});
    }
    if(method==='POST'&&route==='/knowledge'){
      const cfg=await target(env,brain),s=await snapshot(cfg),path=safePath(body.path);
      if(!/^(knowledge|raw|skills)\//.test(path))fail(400,'Write restricted to knowledge/, raw/, skills/');
      const content=field(body.content,'content',true,100000),current=await read(cfg,s,path);
      expected(body,current);
      if(path.startsWith('raw/')&&current)fail(409,'Raw captures are immutable');
      if(current?.content===content)return response({ok:true,unchanged:true,path,sha:current.sha,commit:s.commit});
      const commit=await atomic(cfg,s,{[path]:content},field(body.commit_message,'commit_message',false,200)||'knowledge: '+path);
      return response({ok:true,path,commit});
    }
    fail(404,'Route not found');
  }catch(e){return response({error:e instanceof HttpError?e.message:'Internal error'},e instanceof HttpError?e.status:500);}
}
