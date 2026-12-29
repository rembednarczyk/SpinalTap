import { readFileSync } from "node:fs";
import { splitByTime, wallOf } from "/home/user/SpinalTap/.claude/worktrees/czasy/tools/test-time/src/split.ts";
const r=f=>JSON.parse(readFileSync(f)).files; const po=r("/home/user/SpinalTap/.claude/worktrees/czasy/tools/test-time/data/file-times.json"), D="/tmp/claude-0/s/999399459739/scratchpad/czasy/", przed=r(D+"refresh-przed.json");
const zm=/arm-clip(-cloth)?\.test|arm-load|traffic-junction/; const plain=/packages\/(engine|app)\/|^tools/;
for(const [n,t,k] of [["przed",przed,1],["po, bez pokrycia x0,5",po,.5],["po, bez pokrycia x0,65",po,.65]]){
 const it=Object.keys(t).map(p=>({key:p,path:p})); const sp=splitByTime(it,t,8); const w=Array.from({length:8},()=>[]);
 it.forEach((x,i)=>w[sp.shardOf[i]].push(t[x.path]*(plain.test(x.path)&&!zm.test(x.path)?k:1)));
 const s=w.map(a=>wallOf(a.sort((a,b)=>b-a))/1000); console.log(n,"| zwykła [min]",s.map(x=>((x+75)/60).toFixed(1)).join(" "),"| wolna x1,6",s.map(x=>((x*1.6+90)/60).toFixed(1)).join(" "));}
