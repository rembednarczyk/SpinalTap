import { writeFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
const W="/home/user/SpinalTap/.claude/worktrees/obsada", D=import.meta.dirname;
const { chromium } = createRequire(W+"/package.json")("@playwright/test");
const { PUBLIC, serve, builtPage } = await import(W+"/tools/character-preview/src/site.ts");
const server=await serve(await builtPage(W+"/tools/animations/src/porownaj/film/page"),[]);
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const c=(from,to=[0,.8,0])=>({from,to,fov:.62});
const F=[2.5,1.1,2.7],B=[2.5,1.1,-2.7],G="wstawanie-powalony";
const L=[["bieg",.1,c([3.6,1.1,0])],["bieg",.4,c(F)],["bieg",.6,c(F)],[G,4.1,c([2.5,1.2,-3.1],[0,.7,-.4])],[G,4.1,c([2.5,1.2,2.3],[0,.7,-.4])],["chod",.5,c(F)]];
try{
  const page=await browser.newPage({viewport:{width:800,height:760}});
  page.on("pageerror",e=>console.error("strona",e.message));
  await page.goto(`${server.url}/?quality=high&obsada`);
  await page.waitForFunction(()=>window.ruch!==undefined,null,{timeout:90000});
  const m=JSON.parse(readFileSync(PUBLIC+"/models/manifest.json","utf8").replace(/"url": ?"/g,`"url": "${server.url}/gra/models/`));
  await page.evaluate(x=>window.ruch.load(x),m);
  for(const [i,[take,from,camera]] of L.entries()){
    const {pictures:p}=await page.evaluate(async s=>window.ruch.shoot(s),{who:"ume",take,name:"x",from,seconds:1/30,slow:1,camera});
    console.log(i,take,from,p.length); writeFileSync(`${D}/m${i}.jpg`,Buffer.from(p[0].slice(p[0].indexOf(",")+1),"base64"));
  }
}finally{await browser.close();server.close();}
