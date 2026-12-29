import fs from "node:fs";
const d = JSON.parse(fs.readFileSync(process.argv[2])); 
for (const k of Object.keys(d).filter((k) => k.endsWith("nowe")).sort((a,b)=>a.split("|")[0].localeCompare(b.split("|")[0])||+a.split("|")[1]-b.split("|")[1])) { const a = d[k.replace("nowe","dzis")], b = d[k];
 const c = (x) => `${a[x]?.[0]}>${b[x]?.[0]}(${b[x]?.[1]})`;
 console.log(k.replace("|nowe","").padEnd(28), ["cm","deg","stopadeg","mied","glowa","klatkadeg"].map((x)=>x+" "+c(x)).join("  "), "low", a.low, b.low, b.NaN?"NaN!":""); }
