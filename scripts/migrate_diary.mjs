#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
const args=process.argv.slice(2),get=k=>args.includes(k)?args[args.indexOf(k)+1]:undefined;
const source=get('--source'),legacy=get('--legacy-project'),project=get('--project');
if(!source||!legacy||!project||!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(project))throw Error('Require --source, --legacy-project and exact --project owner/repo');
const entries=[];
for(const name of fs.readdirSync(source).sort()){
  const id=name.match(/^(\d{4}-\d{2}-\d{2})_([a-z0-9][a-z0-9_-]{0,79})\.md$/);if(!id)continue;
  const file=path.join(source,name);if(!fs.lstatSync(file).isFile())continue;
  const content=fs.readFileSync(file,'utf8');
  const fm=content.match(/^---\r?\n([\s\S]*?)\r?\n---/);if(!fm)throw Error('Missing frontmatter: '+name);
  const p=fm[1].match(/^project:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  if(p!==legacy)continue;
  entries.push({project,date:id[1],slug:id[2],title:'Migrated legacy session '+id[2],outcome:'Migrated',goal:'Preserve original episodic record',what_happened:content});
}
console.log(JSON.stringify({project,legacy_project:legacy,entries:entries.map(e=>e.date+'_'+e.slug),apply:args.includes('--apply')},null,2));
if(args.includes('--apply')){
  const url=new URL(process.env.BRAIN_GATEWAY_URL||'');if(url.protocol!=='https:'||url.username||url.password)throw Error('Trusted HTTPS gateway required');
  const key=process.env.BRAIN_GATEWAY_KEY;if(!key)throw Error('Missing BRAIN_GATEWAY_KEY');
  for(const entry of entries){
    const r=await fetch(new URL('/diary',url),{method:'POST',redirect:'error',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify(entry)});
    if(!r.ok)throw Error('Migration stopped at '+entry.slug+' (HTTP '+r.status+'); previously committed entries are safe to retry');
    const result=await r.json();if(!result.ok||result.project!==project.toLowerCase()||!result.commit)throw Error('Unexpected migration result');
    console.log(JSON.stringify({entry:result.entry_id,page:result.page,commit:result.commit,duplicate:result.duplicate}));
  }
}
