import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { handleRequest } from '../src/core.mjs';
import { planEntry,diaryState,fingerprintInput,cleanPath } from '../src/memory.mjs';
const brain='kntdec02/anyonecanbeahero',project='kntdec02/demo';
const env={GATEWAY_API_KEY:'key',GITHUB_TOKEN:'test',BRAIN_ALLOWED_REPOS:project};
const hash=s=>createHash('sha1').update(s).digest('hex');
function mockGitHub(){
  const repositories=new Map();let sequence=0;
  for(const name of [brain,project]){
    const head=hash(name),tree=hash(head),files=name===brain?{'BOOT.md':'# BOOT','INDEX.md':'# INDEX','diary/TIMELINE.md':'pointer'}:{'README.md':'source'};
    repositories.set(name,{head,trees:new Map([[tree,files]]),commits:new Map([[head,{tree,parent:null}]]),conflict:false});
  }
  const json=(data,status=200)=>new Response(JSON.stringify(data),{status});
  const fetch=async(url,init={})=>{
    const u=new URL(url),m=u.pathname.match(/^\/repos\/([^/]+\/[^/]+)(.*)$/);
    if(!m||!repositories.has(m[1]))return json({},404);
    const repo=repositories.get(m[1]),p=decodeURIComponent(m[2]),method=init.method||'GET',body=init.body?JSON.parse(init.body):{};
    if(!p)return json({default_branch:'main'});
    if(p==='/git/ref/heads/main')return json({object:{sha:repo.head}});
    if(p.startsWith('/git/commits/')&&method==='GET'){const c=repo.commits.get(p.split('/').at(-1));return c?json({tree:{sha:c.tree}}):json({},404);}
    if(p.startsWith('/git/trees/')&&method==='GET'){const files=repo.trees.get(p.split('/').at(-1));return files?json({tree:Object.entries(files).map(([path,c])=>({path,mode:'100644',type:'blob',sha:hash(c)})),truncated:false}):json({},404);}
    if(p.startsWith('/contents/')){const c=repo.commits.get(u.searchParams.get('ref')),files=repo.trees.get(c?.tree),path=p.slice(10),content=files?.[path];return content===undefined?json({},404):json({sha:hash(content),encoding:'base64',content:Buffer.from(content).toString('base64')});}
    if(p==='/git/trees'&&method==='POST'){const files={...repo.trees.get(body.base_tree)};for(const e of body.tree)files[e.path]=e.content;const sha=hash(JSON.stringify(files));repo.trees.set(sha,files);return json({sha});}
    if(p==='/git/commits'&&method==='POST'){const sha=hash(body.tree+body.parents[0]+sequence++);repo.commits.set(sha,{tree:body.tree,parent:body.parents[0]});return json({sha});}
    if(p==='/git/refs/heads/main'&&method==='PATCH'){
      if(body.force||repo.conflict||repo.commits.get(body.sha)?.parent!==repo.head){repo.conflict=false;return json({},422);}
      repo.head=body.sha;return json({object:{sha:repo.head}});
    }
    return json({path:p,method},500);
  };
  const files=name=>{const r=repositories.get(name);return r.trees.get(r.commits.get(r.head).tree);};
  const change=(name,p,value)=>{const r=repositories.get(name),old=r.head,next={...files(name),[p]:value},tree=hash(JSON.stringify(next)),head=hash(tree+sequence++);r.trees.set(tree,next);r.commits.set(head,{tree,parent:old});r.head=head;};
  return {fetch,files,repositories,change};
}
const request=(path,body,key='key')=>handleRequest(new Request('https://local'+path,{method:body===undefined?'GET':'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}),env);
const entry=i=>({project,date:'2026-12-16',slug:'entry-'+i,title:'Entry '+i,outcome:'Done',goal:'Goal',what_happened:'Observed change'});
async function withMock(run){const old=globalThis.fetch,mock=mockGitHub();globalThis.fetch=mock.fetch;try{await run(mock)}finally{globalThis.fetch=old;}}
test('pure rotation, conflict, path and fingerprint invariants',()=>{
  let index={version:1,entries:{}};
  for(let i=1;i<=21;i++){const result=planEntry(index,'2026-12-16_entry-'+i,'a'.repeat(64));assert.equal(result.page,i<=20?1:2);index=result.index;}
  assert.equal(diaryState(index).last,2);
  assert.equal(planEntry(index,'2026-12-16_entry-1','a'.repeat(64)).duplicate,true);
  assert.equal(planEntry(index,'2026-12-16_entry-1','b'.repeat(64)).conflict,true);
  assert.throws(()=>cleanPath('../x'));
  assert.equal(fingerprintInput([{path:'.ai-cache/a',mode:'100644',type:'blob',sha:'a'}]),'');
});
test('auth, boot and repository isolation',()=>withMock(async mock=>{
  assert.equal((await request('/health',undefined,'wrong')).status,200);
  assert.equal((await request('/boot',undefined,'wrong')).status,401);
  assert.equal((await request('/boot?project=other/no')).status,403);
  assert.equal((await request('/note?project='+project+'&path=README.md')).status,403);
  const r=await request('/boot?project='+project);assert.equal(r.status,200);assert.equal((await r.json()).boot,'# BOOT');
  assert.equal(Object.keys(mock.files(project)).length,1);
}));
test('local diary rolls at 20, deduplicates and rejects changed IDs',()=>withMock(async mock=>{
  for(let i=1;i<=21;i++){const r=await request('/diary',entry(i));assert.equal(r.status,200,await r.clone().text());}
  const index=JSON.parse(mock.files(project)['.ai-cache/diary/index.json']);
  assert.equal(diaryState(index).last,2);
  assert.equal(index.entries['2026-12-16_entry-21'].page,2);
  assert.equal((await (await request('/diary',entry(1))).json()).duplicate,true);
  assert.equal((await request('/diary',{...entry(1),title:'Changed'})).status,409);
  assert.equal(mock.files(brain)['.ai-cache/diary/index.json'],undefined);
}));
test('concurrent ref conflict is retried without duplicate entry',()=>withMock(async mock=>{
  mock.repositories.get(project).conflict=true;
  const r=await request('/diary',entry(1));assert.equal(r.status,200,await r.clone().text());
  assert.equal(Object.keys(JSON.parse(mock.files(project)['.ai-cache/diary/index.json']).entries).length,1);
}));
test('cache verifies evidence and freshness and rejects stale source',()=>withMock(async mock=>{
  const head=mock.repositories.get(project).head;
  const body={project,map_content:'# Map',source_commit:head,evidence_paths:['README.md'],expected_sha:null};
  assert.equal((await request('/cache',{...body,evidence_paths:['missing']})).status,400);
  const r=await request('/cache',body);assert.equal(r.status,200,await r.clone().text());
  const get=async()=>(await (await request('/cache?project='+project)).json());
  assert.equal((await get()).retrieval.status,'fresh');
  await request('/diary',entry(1));assert.equal((await get()).retrieval.status,'fresh');
  assert.equal((await request('/cache',body)).status,409);
  mock.change(project,'README.md','new source');
  assert.equal((await get()).retrieval.status,'stale');
  assert.equal((await request('/cache',{...body,expected_sha:(await get()).map_sha})).status,409);
}));
test('knowledge writes require expected SHA and do not escape scopes',()=>withMock(async()=>{
  assert.equal((await request('/knowledge',{path:'gateway/src/core.mjs',content:'x',expected_sha:null})).status,400);
  assert.equal((await request('/knowledge',{path:'knowledge/x.md',content:'x'})).status,400);
  assert.equal((await request('/knowledge',{path:'knowledge/x.md',content:'x',expected_sha:null})).status,200);
  assert.equal((await request('/knowledge',{path:'knowledge/x.md',content:'y',expected_sha:null})).status,409);
}));
