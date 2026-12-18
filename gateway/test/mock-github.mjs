import { createHash } from 'node:crypto';
const brain='kntdec02/anyonecanbeahero',project='kntdec02/demo';
const hash=s=>createHash('sha1').update(s).digest('hex');
export function mockGitHub(){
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
