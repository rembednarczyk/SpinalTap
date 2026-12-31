import { writeFileSync, readFileSync } from "node:fs";
const W="/home/user/SpinalTap/.claude/worktrees/obsada";
import { createRequire } from "node:module";
const { chromium } = createRequire(W+"/package.json")("@playwright/test");
const { PUBLIC, serve } = await import(W+"/tools/character-preview/src/site.ts");
const O=process.argv[2];
const server=await serve(O+"/strona",[]);
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const cam={from:[3.6,1.1,0],to:[0,0.85,0],fov:0.62};
const S="bieg-postoj-bieg",U="wstawanie-ogluszony";
const wynik={}; let kiedy,cel,licz=0;
try{
 for(const col of ["nowe","dzis"]){
  const page=await browser.newPage({viewport:{width:800,height:760}});
  page.on("pageerror",e=>console.error("strona",e.message));
  await page.goto(`${server.url}/?quality=high${col==="dzis"?"&ruch=dawny":""}&obsada`);
  await page.waitForFunction(()=>window.ruch!==undefined,null,{timeout:90000});
  const m=JSON.parse(readFileSync(PUBLIC+"/models/manifest.json","utf8").replace(/"url": ?"/g,`"url": "${server.url}/gra/models/`));
  await page.evaluate(x=>window.ruch.load(x),m);
  for(const [who,take,from,seconds] of [["ganger",S,-0.2,0.8],["kaito",S,-0.2,0.8],["mori",S,-0.2,0.8],[undefined,S,-0.2,0.8],["goro",U,0,1],["genzo",U,0,1],[undefined,U,0,1]]){
   const j=await page.evaluate(async s=>(await window.ruch.shoot(s,true)).joints,{...(who?{who}:{}),take,name:"x",from,seconds,slow:2,camera:cam});
   wynik[`${col}|${who??"seki"}|${take}`]=j.map(a=>a.map(v=>Math.round(v*10000)/10000));
  }
  writeFileSync(O+"/liczby.json",JSON.stringify(wynik)); console.log(col,"liczby");
  if(!kiedy){const n=60,J=wynik[`nowe|goro|${U}`],k=J.length/n; let b=9;
   for(let i=2;i<n;i++){const f=J.slice(i*k,i*k+k),h=f.find(p=>p[3]===0.27); for(const p of f) if(p[3]===0.09&&Math.hypot(p[0]-h[0],p[2]-h[2])<0.9&&p[1]<b){b=p[1];kiedy=i/60;cel=p;}} console.log("dłoń Goro",b,kiedy,cel);}
  const [x,,z]=cel, d=Math.sign(x)||1;
  const L=[["goro",{take:U,who:"goro",name:"g",from:kiedy,seconds:1/30,slow:1,camera:{from:[x+d*1.5,0.55,z+0.9],to:[x*0.6,0.2,z],fov:0.7}}],["stop0",{take:S,who:"ganger",name:"s",from:-1/60,seconds:1/30,slow:1,camera:cam}],["stop1",{take:S,who:"ganger",name:"s",from:1/60,seconds:1/30,slow:1,camera:cam}]];
  for(const [n,s] of L){const r=await page.evaluate(async s=>(await window.ruch.shoot(s)).pictures,s); licz+=r.length; writeFileSync(`${O}/moj-${n}-${col}.jpg`,Buffer.from(r[0].slice(r[0].indexOf(",")+1),"base64"));}
  await page.close();
 }
}finally{await browser.close();server.close();}
console.log("kadrów",licz);
