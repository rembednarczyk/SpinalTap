import { readFileSync } from "node:fs";
const S="/tmp/claude-0/s/999399459739/scratchpad/v3-ciala/"; const rd=(f)=>new Map(readFileSync(S+f,"utf8").trim().split("\n").map(JSON.parse).map(r=>[r.id,r]));
for (const f of process.argv.slice(2)) { const [a,b]=[rd(`baza${f}.jsonl`),rd(`po${f}.jsonl`)]; const ids=[...b.keys()].filter(i=>a.has(i)); console.log(`== ${f}: po ${b.size}, baza ${a.size}, wspólnych ${ids.length}`);
 const mx=(m,k)=>ids.reduce((p,i)=>m.get(i)[k]>p[0]?[m.get(i)[k],i]:p,[-1]); const mn=(m,k)=>ids.reduce((p,i)=>m.get(i)[k]<p[0]?[m.get(i)[k],i]:p,[1e9]);
 for (const k of ["early","late","foot","knee","wrist"]) console.log(k.padEnd(6),"baza",mx(a,k).join(" "),"| po",mx(b,k).join(" "));
 for (const k of ["gap","low"]) console.log(k.padEnd(6),"baza",mn(a,k).join(" "),"| po",mn(b,k).join(" "));
 const w={early:5,late:5,foot:1,knee:1,wrist:1.5,gap:-10}; for (const [k,by] of Object.entries(w)) { const l=ids.map(i=>[by>0?b.get(i)[k]-a.get(i)[k]:a.get(i)[k]-b.get(i)[k],i]).filter(([d,i])=>d>Math.abs(by)&&(k!=="gap"||b.get(i).gap<110)).sort((p,q)=>q[0]-p[0]); console.log(` gorzej ${k}: ${l.length}`); for (const [,i] of l.slice(0,5)) { const [x,y]=[a.get(i),b.get(i)]; const t={early:"early",late:"tl",gap:"tg"}[k]??"t"+k; console.log(`    ${i}: ${x[k]} (${x[t]}s) -> ${y[k]} (${y[t]}s) n ${x.n}->${y.n}`);} } }
