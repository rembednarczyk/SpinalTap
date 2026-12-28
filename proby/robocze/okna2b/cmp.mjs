import { readFileSync } from "node:fs"; const [a,b]=["przed","po"].map(f=>JSON.parse(readFileSync(f+".json")));
const dirs={}; const ex={}; const seen=new Set();
for(let i=0;i<a.length;i++){const A=a[i],B=b[i]; if(A.error||B.error){console.log("ERR",A.size,A.locale,A.name,A.error,B.error);continue;}
 const box=new Map(B.boxes.map(x=>[x[0],x.slice(1)])); const boxA=new Map(A.boxes.map(x=>[x[0],x.slice(1)]));
 const m=new Map(A.edges.map(e=>[e[0]+"|"+e[1],e[2]]));
 for(const e of B.edges){const k=e[0]+"|"+e[1]; if(!m.has(k)||m.get(k)===e[2])continue; const old=m.get(k); const d=e[1].slice(5);
  const kind= old===null?"null->x": e[2]===null?"x->null":"x->y"; dirs[d+" "+kind]=(dirs[d+" "+kind]??0)+1;
  const key=d+" "+kind+" "+A.name.replace(/^(tytuł|pauza) /,"")+" "+e[0]; if(seen.has(key))continue; seen.add(key);
  (ex[d+" "+kind]??=[]).push(`${A.size} ${A.locale} ${A.name}: ${e[0]} [${box.get(e[0])}] bylo ${old} [${box.get(old)}] jest ${e[2]} [${box.get(e[2])}]`);
 }}
console.log(dirs); for(const k of (process.argv[2]??"Left,Right").split(","))for(const kk in ex)if(kk.startsWith(k)){console.log("##",kk,ex[kk].length);console.log(ex[kk].filter((_,i)=>i%Math.ceil(ex[kk].length/+process.argv[3])==0).join("\n"));}
