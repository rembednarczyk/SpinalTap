import fs from "node:fs";
const d = JSON.parse(fs.readFileSync(process.argv[2]));const by={};
for (const k of Object.keys(d).filter((k)=>k.endsWith("nowe"))){const a=d[k.replace("nowe","dzis")],b=d[k];console.log(k.replace("|nowe","").padEnd(26),["mied","glowa","cm","deg"].map((x)=>`${x} ${a[x]?.[0]}>${b[x]?.[0]}(${b[x]?.[1]})`).join(" "))}
