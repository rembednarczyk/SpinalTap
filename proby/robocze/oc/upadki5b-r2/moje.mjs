import { readFileSync, writeFileSync } from "node:fs"; import { join } from "node:path"; import { createRequire } from "node:module";
const D2="/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/oc/upadki5b-r2";const W="/home/user/SpinalTap/.claude/worktrees/upadki/";
const {PUBLIC,builtPage,serve}=await import(W+"tools/character-preview/src/site.ts");
const { chromium } = createRequire(W+"package.json")("@playwright/test");
const server=await serve(await builtPage(W+"tools/animations/src/porownaj/film/page"),[]);
const c=(from,to,fov=.5)=>({from,to,fov});
const L=[
 ["upadek-kucki-przod-tulow","kaito",.13,c([3.4,.35,0],[0,.55,0],.6)],
 ["upadek-kucki-przod-tulow","kaito",.2,c([3.4,.35,0],[0,.55,0],.6)],
 ["upadek-kucki-przod-tulow","kaito",.3,c([3.4,.35,0],[0,.55,0],.6)],
 ["upadek-stoi-tyl-glowa","kaito",3.3,c([3.4,.25,.5],[0,.25,.5])],
 ["upadek-stoi-prawo-tulow","kaito",3.3,c([-.5,.25,3.2],[-.5,.25,0])],
 ["upadek-stoi-tyl-glowa","kaito",1.9,c([3.4,.25,.3],[0,.5,.3],.6)],
];
const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{const p=await b.newPage({viewport:{width:800,height:760}});p.on("pageerror",e=>console.error(e.message));
await p.goto(`${server.url}/?quality=high&obsada&siatka`);await p.waitForFunction(()=>window.ruch!==undefined,null,{timeout:90000});
const m=readFileSync(join(PUBLIC,"models/manifest.json"),"utf8").replace(/"url": ?"/g,`"url": "${server.url}/gra/models/`);
await p.evaluate(x=>window.ruch.load(x),JSON.parse(m));
for(const [i,[take,who,from,camera]] of L.entries()){const {pictures}=await p.evaluate(s=>window.ruch.shoot(s),{take,who,name:"",from,seconds:1/30,slow:1,camera});writeFileSync(`${D2}/m${i}.jpg`,Buffer.from(pictures[0].split(",")[1],"base64"));console.log(i)}
}finally{await b.close();await server.close?.();process.exit(0)}
