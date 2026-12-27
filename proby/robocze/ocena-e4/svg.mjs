import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const r=createRequire("/home/user/SpinalTap/package.json"); let c; for(const m of ["playwright","@playwright/test","playwright-core"]) try{c=r(m).chromium;break}catch{}
const b=await c.launch(); const p=await b.newPage({viewport:{width:1800,height:1200}});
await p.setContent("<style>body{margin:0;background:#aab}svg{width:1800px;height:1200px}</style>"+readFileSync(process.argv[2],"utf8")); await p.screenshot({path:process.argv[3]}); await b.close();
