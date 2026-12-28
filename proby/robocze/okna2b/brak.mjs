import { readFileSync } from "node:fs"; const agg={};
for(const f of process.argv.slice(2))for(const x of JSON.parse(readFileSync(f)))if(x.missing?.length){const k=x.name;(agg[k]??=[]).push(x.size+" "+x.locale+": "+x.missing.join("; "));}
for(const k in agg){console.log("#",k,agg[k].length);console.log("  "+agg[k].slice(0,3).join("\n  ").slice(0,600));}
