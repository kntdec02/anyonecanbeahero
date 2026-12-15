#!/usr/bin/env node
// Validate local Brain memory without regenerating a global episode index.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { diaryState,pagePath } from '../gateway/src/memory.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const index=JSON.parse(fs.readFileSync(path.join(root,'.ai-cache/diary/index.json'),'utf8'));
const {last}=diaryState(index);
const dir=path.join(root,'.ai-cache/diary');
const pages=fs.readdirSync(dir).filter(f=>/^\d{4}\.md$/.test(f)).sort();
if(JSON.stringify(pages)!==JSON.stringify(Array.from({length:last},(_,i)=>path.basename(pagePath(i+1)))))throw Error('Diary index/page mismatch');
for(const [id,entry] of Object.entries(index.entries))if(!fs.readFileSync(path.join(root,pagePath(entry.page)),'utf8').includes('Entry ID: '+id+'\n'))throw Error('Missing diary entry '+id);
const sessions=path.join(root,'diary/sessions');
if(fs.existsSync(sessions)&&fs.readdirSync(sessions).some(f=>f.endsWith('.md')))throw Error('Legacy session files remain; migrate before sync');
const projects=path.join(root,'projects');
for(const p of fs.readdirSync(projects,{withFileTypes:true}))if(p.isDirectory()&&p.name!=='_template'&&fs.existsSync(path.join(projects,p.name,'DIARY.md')))throw Error('Central diary mirror detected: '+p.name);
const ignored=new Set(['.git','.obsidian','node_modules','graphify-out','gateway','.wrangler','.vercel']);
const files=[];
function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(ignored.has(e.name))continue;const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(e.isFile()&&e.name.endsWith('.md'))files.push(p);}}
walk(root);
const targets=new Set(files.flatMap(f=>[path.relative(root,f).split(path.sep).join('/').replace(/\.md$/,''),path.basename(f,'.md')]));
for(const f of files){
  const rel=path.relative(root,f).split(path.sep).join('/');
  if(rel.startsWith('templates/')||rel.startsWith('prompts/')||rel.endsWith('/_template.md'))continue;
  const text=fs.readFileSync(f,'utf8').replace(/\x60{3}[\s\S]*?\x60{3}/g,'').replace(/\x60[^\x60]*\x60/g,'');
  for(const m of text.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)){
    const link=m[1].trim().replace(/\\$/,'').replace(/\.md$/,'');
    if(link&&!link.includes('<')&&!link.includes('{{')&&!targets.has(link))throw Error('Broken wikilink '+link+' in '+rel);
  }
}
if(process.env.CI==='true')execFileSync(process.execPath,['--test','test/core.test.mjs'],{cwd:path.join(root,'gateway'),stdio:'inherit'});
if(process.argv.includes('--graphify'))execFileSync('graphify',['.','--obsidian','--obsidian-dir','.'],{cwd:root,stdio:'inherit'});
console.log('Brain local diary and wikilinks validated; no global mirrors regenerated.');
