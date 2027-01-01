import { readFileSync } from "node:fs"; import { request } from "node:http";
const S="/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie", O=process.argv[2], z=JSON.parse(readFileSync(S+"/sceny6.json","utf8")).sceny.rzadA, ume=[326.0,-88.5], kai=[326.0,-89.94], sek=[326.0,-89.22];
const K={ "ume-skos":{kto:ume,d:2,fov:26,az:2.2,el:.35}, "ume-t10":{kto:ume,d:10,fov:30,az:3.14,el:0,sam:1}, "kaito-skos":{kto:kai,d:1.5,fov:26,az:2.4}, "kaito-bok":{kto:kai,d:1.5,fov:26,az:-1.5}, "seki-bok":{kto:sek,d:1.5,fov:26,az:-0.9}, "seki-3":{kto:sek,d:3,fov:40,prosto:1} };
const post=(o)=>new Promise((ok,no)=>{const r=request({port:8798,host:"127.0.0.1",method:"POST"},(m)=>{m.on("data",(d)=>process.stdout.write(d));m.on("end",ok)});r.on("error",no);r.setTimeout(0);r.end(typeof o==="string"?o:JSON.stringify(o))});
await post({dist:S+"/dist-po",par:z.par+"&shading=sheet",godzina:z.godzina,shader:false,scena:z.scena,kadry:Object.entries(K).map(([k,v])=>({...v,plik:`${O}/w/${k}.png`}))});
await post("stop").catch(()=>{});
