import { variantOf, backgroundVariantOf, backgroundLookOf } from "/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/engine/src/renderer/model-variant";
import { resolveModel, pickFromPool } from "/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/engine/src/renderer/model-cast";
import { readFileSync } from "node:fs";
const m = JSON.parse(readFileSync("/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/app/public/models/manifest.json","utf8"));
const fnv=(t:string)=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h;};
const out:any={cast:{},bg:{}};
for(const [k,s] of Object.entries<any>(m.cast)) out.cast[k]={url:s.url,scale:s.scale,v:variantOf(s.variant??0,s.dress)};
const bg=(k:string,pool:string)=>{const p=pickFromPool(m.pools[pool],fnv(k))!;const id=backgroundVariantOf(fnv(k));return {url:p.url,scale:p.scale,id,v:backgroundLookOf(id,pool,pool==="ganger"||pool==="corpo")}};
for(const k of process.argv[2]!.split(",")){const [p,key]=k.split(":");out.bg[key!]=bg(key!,p!);}
console.log(JSON.stringify(out));
