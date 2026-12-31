import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const W="/home/user/SpinalTap/.claude/worktrees/obsada", D=import.meta.dirname;
const { PUBLIC, builtPage, serve } = await import(W+"/tools/character-preview/src/site.ts");
const { chromium } = createRequire(W+"/tools/animations/package.json")("@playwright/test");
const c=(from,to=[0,0.85,0])=>({from,to,fov:0.62});
const SH=[
 {take:"bieg",who:"sachiko",name:"sach-bieg",from:0,seconds:0.75,slow:1,camera:c([3.8,1.1,0])},
 {take:"chod",who:"sachiko",name:"sach-chod-przod",from:0,seconds:1.1,slow:1,camera:c([1.6,1.2,3.4])},
 {take:"bieg-stop",who:"ume",name:"ume-stop",from:-0.2,seconds:1.2,slow:1,camera:c([3.8,1.1,0])}];
const server=await serve(await builtPage(join(W,"tools/animations/src/porownaj/film/page")),[]);
const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
console.log("pid",process.pid);
try{ for(const k of ["nowe","dzis"]){
 const p=await b.newPage({viewport:{width:800,height:760}});
 p.on("pageerror",e=>console.log("ERR",e.message));
 await p.goto(`${server.url}/?quality=high${k==="dzis"?"&ruch=dawny":""}&obsada`);
 await p.waitForFunction(()=>window.ruch!==undefined,null,{timeout:120000});
 const m=readFileSync(join(PUBLIC,"models/manifest.json"),"utf8").replace(/"url": ?"/g,`"url": "${server.url}/gra/models/`);
 await p.evaluate(m=>window.ruch.load(m),JSON.parse(m));
 for(const s of SH){ const {pictures}=await p.evaluate(s=>window.ruch.shoot(s),s);
  const d=join(D,"moje",s.name+"-"+k); mkdirSync(d,{recursive:true});
  pictures.forEach((u,i)=>writeFileSync(join(d,String(i).padStart(4,"0")+".jpg"),Buffer.from(u.slice(u.indexOf(",")+1),"base64")));
  console.log(k,s.name,pictures.length,new Date().toISOString()); }
 await p.close(); } } finally { await b.close(); server.close(); }
console.log("GOTOWE");
