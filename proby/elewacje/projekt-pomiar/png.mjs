import { createRequire } from "node:module"; import { execSync } from "node:child_process"; import { join } from "node:path"; import { readFileSync } from "node:fs";
const { chromium } = createRequire(join(execSync("npm root -g").toString().trim(),"x.js"))("playwright");
const svg=readFileSync("rodziny.svg","utf8"); const [,w,h]=svg.match(/width="(\d+)" height="(\d+)"/);
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:+w,height:+h}}); await p.setContent(`<body style="margin:0">${svg}</body>`); await p.screenshot({path:"rodziny.png"}); await b.close();
