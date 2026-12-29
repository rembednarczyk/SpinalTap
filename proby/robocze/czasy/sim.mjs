// Symulacja kolejności: 3 robotników, projekty isolated potem shared, rzeczywiste czasy
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
const W="/home/user/SpinalTap/.claude/worktrees/czasy/";
const order = { size:(a)=>[...a].sort((x,y)=>y.size-x.size) };
order.now = (a)=>{const s=order.size(a); const l=s.reduce((m,x)=>x.est>(m?.est??0)?x:m,undefined); return l?[l,...s.filter(x=>x!==l)]:s;};
order.lpt=(a)=>[...a].sort((x,y)=>y.est-x.est);
// ogon: krótkie na koniec; reszta jak dziś
order.tail=(a)=>{const s=order.now(a); const byT=[...s].sort((x,y)=>x.est-y.est); const tot=s.reduce((q,x)=>q+x.est,0); const tail=new Set(); let c=0; for(const x of byT){ if(c>=tot*0.2)break; c+=x.est; tail.add(x);} return [...s.filter(x=>!tail.has(x)),...order.lpt([...tail])];};
const run=(list)=>{const w=[0,0,0]; for(const x of list){const i=w.indexOf(Math.min(...w)); w[i]+=x.ms;} return Math.max(...w)};
const times=JSON.parse(readFileSync(W+"tools/test-time/data/file-times.json")).files;
const D="/tmp/claude-0/s/999399459739/scratchpad/czasy/"; const med={};
const sum={ideal:0,now:0,tail:0,lpt:0}; const worst={now:0,tail:0,lpt:0};
for(const r of readdirSync(D).filter(x=>/^r5/.test(x))) for(const d of readdirSync(D+r).filter(x=>/unit-times-\d-attempt-1$/.test(x))){
 const n=d[11]; const f=JSON.parse(readFileSync(`${D}${r}/${d}/unit-times-${n}.json`)).files;
 const items=Object.entries(f).map(([p,x])=>({p,ms:x.ms,est:times[p]??0,size:existsSync(W+p)?statSync(W+p).size:0,iso:/packages\/(ui|app|narrative)\//.test(p)}));
 const iso=items.filter(x=>x.iso), sh=items.filter(x=>!x.iso); const ideal=items.reduce((s,x)=>s+x.ms,0)/3;
 const o={}; for(const k of ["now","tail","lpt"]) {
   // najdłuższy globalnie tylko w swoim projekcie
   o[k]=run([...(k==="now"?nowG(iso,items):order[k](iso)),...(k==="now"?nowG(sh,items):order[k](sh))]); }
 console.log(r.slice(-6),n,"ideal",(ideal/1000).toFixed(0),...Object.entries(o).map(([k,v])=>k+" "+(v/1000).toFixed(0))); for(const k in o){sum[k]+=o[k]; worst[k]=Math.max(worst[k],o[k]-ideal);} sum.ideal+=ideal;
}
function nowG(a,all){const l=all.reduce((m,x)=>x.est>(m?.est??0)?x:m,undefined); const s=order.size(a); return s.includes(l)?[l,...s.filter(x=>x!==l)]:s;}
console.log(Object.entries(sum).map(([k,v])=>k+" "+(v/1000|0)), Object.entries(worst).map(([k,v])=>k+" +"+(v/1000|0)));
