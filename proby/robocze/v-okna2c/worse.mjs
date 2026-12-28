import { readFileSync } from "node:fs"; const [pa,pb]=process.argv.slice(2); const [a,b]=[pa,pb].map(f=>JSON.parse(readFileSync(f)));
let n=0;const agg={};
for(let i=0;i<a.length;i++){const A=a[i],B=b[i]; if(A.error||B.error)continue; const box=new Map(B.boxes.map(x=>[x[0],x.slice(1)]));
 const m=new Map(A.edges.map(e=>[e[0]+"|"+e[1],e[2]]));
 const gap=(p,q)=>Math.max(0,q[0]-p[2],p[0]-q[2]); const mid=(p,q)=>Math.abs(p[0]+p[2]-q[0]-q[2])/2;
 for(const e of B.edges){const k=e[0]+"|"+e[1]; const old=m.get(k); if(!old||!e[2]||old===e[2]||old==="-"||!/Down|Up/.test(e[1]))continue;
  const F=box.get(e[0]),O=box.get(old),N=box.get(e[2]); if(!F||!O||!N)continue;
  const ov=Math.min(O[3],N[3])-Math.max(O[1],N[1]); if(ov<=0)continue;
  if(gap(F,N)>gap(F,O)){n++;const key=A.name+" "+e[1]+" "+A.locale;(agg[key]??=[]).push(`${A.size} ${e[0]} [${F}] bylo ${old} [${O}] jest ${e[2]} [${N}]`);}
 }}
console.log("gorsze w tym samym pasie:",n); for(const k in agg){console.log("#",k,agg[k].length);console.log("  "+agg[k].slice(0,3).join("\n  "));}
