// bieg.mjs <pomiar.json>: głowa i miednica w biegu, cofnięcia i przyrosty na klatkę, obok oryginału
import fs from "fs";const d=JSON.parse(fs.readFileSync(process.argv[2]))["bieg|nowe"].rows;const o=JSON.parse(fs.readFileSync(new URL("./org2.json",import.meta.url))).runUpper;
const step=(a)=>Math.max(...a.map((v,i)=>i?Math.abs(v-a[i-1]):0)).toFixed(2);
// Cofnięcie: suma spadków między dwoma szczytami, które potem znów rosną (dołek w środku), bez głównego dołu kroku.
const dips=(a)=>{const e=[];for(let i=1;i<a.length-1;i++){if((a[i]-a[i-1])*(a[i+1]-a[i])<0)e.push([i,a[i]])}return e.map(([i,v])=>i+":"+v.toFixed(1)).join(" ")};
const h=d.map(r=>r.head),b=d.map(r=>r.hips);console.log("głowa krok",step(h),"zakres",Math.min(...h),Math.max(...h),dips(h));console.log("miednica krok",step(b),dips(b));
const oh=o.map(r=>r.Head[1]),ob=o.map(r=>r.Hips[1]);console.log("oryginał głowa krok",step(oh),"zakres",Math.min(...oh).toFixed(1),Math.max(...oh).toFixed(1),dips(oh));console.log("oryginał miednica krok",step(ob),dips(ob));
if(process.argv[3])d.slice(0,45).forEach((r,i)=>{const g=o.reduce((q,x)=>Math.abs(x.t-r.clip)<Math.abs(q.t-r.clip)?x:q);console.log(i,r.clip.toFixed(3),"gł",r.head,g.Head[1].toFixed(1),"bi",r.hips,g.Hips[1].toFixed(1),"st",r.feet.map(f=>f[1]).join(" "),"klip",r.low.join(" "))})
