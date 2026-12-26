const S="/tmp/claude-0/s/999399459739/scratchpad";
const { serve, LAUNCH_ARGS, chromium } = await import(`${S}/v3-arena2/tools/zdjecia/src/game.ts`);
const site = await serve(`${S}/v3-arena2-out/dist`); const b = await chromium.launch({ args: LAUNCH_ARGS });
try { for (const q of ["", "?arena=stop"]) {
  const p = await b.newPage({ viewport: { width: 320, height: 320 } }); const js=[]; const err=[];
  p.on("request", r => { if (/\.js(\?|$)/.test(r.url())) js.push(r.url().split("/").pop()); }); p.on("pageerror", e=>err.push(e.message));
  const t=Date.now(); await p.goto(site.url+q);
  await p.waitForFunction((a) => a ? window.__arena?.ready : document.querySelector("button"), !!q, { timeout: 120000 });
  const s=Date.now()-t; await p.waitForTimeout(3000);
  console.log(q||"gra", s+"ms", "js", js.length, "arena:", js.filter(x=>/arena/.test(x)), "main:", js.filter(x=>/^main/.test(x)), "__arena" , await p.evaluate(()=>typeof window.__arena), "bledy", err); await p.close(); } }
finally { await b.close(); site.stop(); }
