import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const r = createRequire("/home/user/SpinalTap/.claude/worktrees/wiatr/package.json"); const r2 = createRequire("/home/user/SpinalTap/.claude/worktrees/wiatr/e2e/x.js");
let pw; for (const n of ["@playwright/test","playwright","playwright-core"]) for (const q of [r,r2]) { try { pw ??= q(n); } catch {} }
const b = await pw.chromium.launch({ args: ["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"] });
const p = await b.newPage(); p.on("console", m => { const t=m.text(); if (/error|fail/i.test(t)) console.log("LOG", t.slice(0,600)); }); p.on("pageerror", e => console.log("ERR", e.message));
await p.setContent("<body></body>"); await p.addScriptTag({ content: readFileSync("/tmp/claude-0/s/999399459739/scratchpad/v2243c/dist/out.js","utf8") });
for (const x of await p.evaluate(() => window.go())) console.log(JSON.stringify(x));
await b.close();
