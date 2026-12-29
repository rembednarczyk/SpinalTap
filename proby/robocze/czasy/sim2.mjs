// Prognoza: nowe projekty, bez pokrycia dla engine/app/tools; podział LPT; różne kolejności
import { readFileSync, statSync, existsSync } from "node:fs";
import { splitByTime } from "/home/user/SpinalTap/.claude/worktrees/czasy/tools/test-time/src/split.ts";
const W="/home/user/SpinalTap/.claude/worktrees/czasy/"; const D="/tmp/claude-0/s/999399459739/scratchpad/czasy/";
const per=JSON.parse(readFileSync(D+"per.json")); const K=+(process.argv[2]??0.5), N=+(process.argv[3]??8), S=+(process.argv[4]??1);
const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]};
const proj=p=>/packages\/app\//.test(p)?"isolated-plain":/packages\/(ui|narr)/.test(p)?"isolated":/packages\/engine|^tools/.test(p)?"shared-plain":"shared";
let items=Object.entries(per).filter(([p])=>existsSync(W+p)).map(([p,d])=>({p,key:p,path:p,proj:proj(p),size:statSync(W+p).size,ms:med(Object.values(d))*(proj(p).endsWith("plain")?K:S)}));
const t=Object.fromEntries(items.map(x=>[x.p,x.ms])); const sp=splitByTime(items,t,N);
const run=l=>{const w=[0,0,0];for(const x of l){const i=w.indexOf(Math.min(...w));w[i]+=x.ms*(0.75+0.5*rnd());}return Math.max(...w)}; let seed=1; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const bySize=a=>[...a].sort((x,y)=>y.size-x.size), max=a=>Math.max(0,...a.map(x=>x.ms));
const front=a=>{const s=bySize(a);const l=s.reduce((m,x)=>x.ms>m.ms?x:m,s[0]);return[l,...s.filter(x=>x!==l)]};
const tail=(a,share)=>{const tot=a.reduce((q,x)=>q+x.ms,0);const T=new Set();let c=0;for(const x of [...a].sort((x,y)=>x.ms-y.ms)){if(c+x.ms>tot*share)break;c+=x.ms;T.add(x);}return[...a.filter(x=>!T.has(x)),...a.filter(x=>T.has(x)).sort((x,y)=>y.ms-x.ms)]};
const names=["isolated","isolated-plain","shared","shared-plain"]; const O={};
O.now=m=>names.flatMap(n=>{const b=m.filter(x=>x.proj===n);return max(b)===max(m)?front(b):bySize(b)});
const blocks=(m,f)=>names.map(n=>m.filter(x=>x.proj===n)).filter(b=>b.length).sort((a,b)=>max(b)-max(a)).flatMap(f);
O.blocks=m=>blocks(m,b=>front(b));
for(const s of [0.1,0.2,0.3,0.4]) O["tail"+s]=m=>blocks(m,b=>tail(front(b),s));
O.lpt=m=>blocks(m,b=>[...b].sort((x,y)=>y.ms-x.ms));
console.log("suma",items.reduce((s,x)=>s+x.ms,0)|0, "ideal/część",(items.reduce((s,x)=>s+x.ms,0)/N/3)|0);
for(const k in O){const r=[];let w=0;for(let s=0;s<N;s++){const m=items.filter((_,i)=>sp.shardOf[i]===s);let q=0;for(let j=0;j<20;j++)q+=run(O[k](m));r.push(q/20)}console.log(k,r.map(x=>x|0).join(" "),"max",Math.max(...r)|0)}
