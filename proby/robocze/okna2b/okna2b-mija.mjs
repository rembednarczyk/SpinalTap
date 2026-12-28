import { readFileSync } from "node:fs"; const agg={},ex={};
for(const f of process.argv.slice(2))for(const x of JSON.parse(readFileSync(f)))for(const s of x.skips??[]){const k=x.name.replace(/ \d$/,"");agg[k]=(agg[k]??0)+1;(ex[k]??=[]).push(x.size+" "+x.locale+" "+s);}
for(const k in agg){console.log("#",k,agg[k]);console.log("  "+ex[k].filter((_,i)=>i%Math.ceil(ex[k].length/6)===0).map(s=>s.slice(0,200)).join("\n  "));}
