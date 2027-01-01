import { readFileSync } from "node:fs"; import { request } from "node:http";
const S="/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie", O=process.argv[2], z=JSON.parse(readFileSync(S+"/sceny4.json","utf8")).sceny.cien, ume=[326.0,-88.5], kai=[326.0,-89.94], sek=[326.0,-89.22];
const K={ "ume-przod":{kto:ume,d:1.5,fov:26,prosto:1}, "ume-bok":{kto:ume,d:1.5,fov:26,az:1.3}, "ume-tyl":{kto:ume,d:1.5,fov:26,az:2.7,el:.35}, "kaito-bok":{kto:kai,d:1.5,fov:26,az:-1.5}, "kaito-tyl":{kto:kai,d:1.5,fov:26,az:2.4}, "seki-bok":{kto:sek,d:1.5,fov:26,az:-0.9} };
const post=(o)=>new Promise((ok,no)=>{const r=request({port:8799,host:"127.0.0.1",method:"POST"},(m)=>{m.on("data",(d)=>process.stdout.write(d));m.on("end",ok)});r.on("error",no);r.setTimeout(0);r.end(typeof o==="string"?o:JSON.stringify(o))});
await post({dist:S+"/dist-po",par:z.par+"&shading=sheet",godzina:z.godzina,shader:false,scena:z.scena,kadry:Object.entries(K).map(([k,v])=>({...v,plik:`${O}/w/${k}.png`}))});
await post("stop").catch(()=>{});
