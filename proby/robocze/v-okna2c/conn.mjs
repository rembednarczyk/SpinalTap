import { readFileSync } from "node:fs";
for (const f of process.argv.slice(2)) { let traps=0, down=0, back=0, ex=[]; const err={};
 for (const x of JSON.parse(readFileSync(f))) { if (x.error) { err[x.name+": "+x.error]=(err[x.name+": "+x.error]??0)+1; continue; }
  const rev=new Map(), up=new Map(); for (const [a,d,b] of x.edges) { if(!b||b==="-")continue; (rev.get(b)??rev.set(b,[]).get(b)).push(a); if(d==="ArrowUp")up.set(a,b); }
  const start=x.edges[0][0]; const s=new Set([start]); for(const n of s) for(const p of rev.get(n)??[]) s.add(p);
  const all=new Set(x.edges.map(e=>e[0])); const t=[...all].filter(n=>!s.has(n)); traps+=t.length; if(t.length) ex.push(`${x.size} ${x.locale} ${x.name}: ${t.slice(0,3)}`);
  for (const [a,d,b] of x.edges) if (d==="ArrowDown"&&b) { down++; if(up.get(b)===a) back++; } }
 console.log(f,"bez drogi do startu",traps,ex.slice(0,5),"dol/gora wraca od razu",back+"/"+down,err); }
