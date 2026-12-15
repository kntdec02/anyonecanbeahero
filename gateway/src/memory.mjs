// Pure memory invariants shared by gateway and local tools.
export function pagePath(page){return ".ai-cache/diary/"+String(page).padStart(4,"0")+".md";}

export function diaryState(index){
  if(!index||index.version!==1||!index.entries||typeof index.entries!=="object"||Array.isArray(index.entries))throw new Error("Invalid diary index");
  const counts=new Map();
  for(const [id,record] of Object.entries(index.entries)){
    if(!/^\d{4}-\d{2}-\d{2}_[a-z0-9][a-z0-9_-]{0,79}$/.test(id)||!record||!Number.isSafeInteger(record.page)||record.page<1||record.page>9999||!(record.digest===null||/^[a-f0-9]{64}$/.test(record.digest)))throw new Error("Invalid diary record: "+id);
    counts.set(record.page,(counts.get(record.page)||0)+1);
  }
  const last=counts.size;
  for(let p=1;p<=last;p++){const n=counts.get(p);if(!n||n>20||(p<last&&n!==20))throw new Error("Invalid diary pagination");}
  return {last,counts};
}

export function planEntry(index,id,digest){
  const {last,counts}=diaryState(index);
  if(Object.hasOwn(index.entries,id)){
    const old=index.entries[id];
    return {duplicate:true,conflict:old.digest!==null&&old.digest!==digest,page:old.page,index};
  }
  const page=last===0?1:(counts.get(last)===20?last+1:last);
  if(page>9999)throw new Error("Diary page limit reached");
  const next={version:1,entries:{...index.entries,[id]:{page,digest}}};
  diaryState(next);
  return {duplicate:false,conflict:false,page,index:next};
}

export function fingerprintInput(tree){
  return tree.filter(x=>(x.type==="blob"||x.type==="commit")&&x.path!==".ai-cache"&&!x.path.startsWith(".ai-cache/"))
    .map(x=>JSON.stringify([x.path,x.mode,x.type,x.sha])).sort().join("\n");
}

export function cleanPath(path){
  if(typeof path!=="string"||!path||path.length>512||/[\x00-\x1f\\]/.test(path)||path.split("/").some(x=>!x||x==="."||x===".."||x.toLowerCase()===".git"))throw new Error("Invalid repository path");
  return path;
}
