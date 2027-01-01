import pw from "/opt/node-tools/node_modules/playwright/index.js"; import { readFileSync, existsSync } from "node:fs";
const R = "/home/user/SpinalTap/.claude/worktrees/main-check/node_modules/.pnpm/@fontsource+rajdhani@5.3.0/node_modules/@fontsource/rajdhani/files/";
const f = (w, s) => `@font-face{font-family:Rajdhani;font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(`${R}rajdhani-${s}-${w}-normal.woff2`).toString("base64")})${s === "latin-ext" ? ";unicode-range:U+0100-02FF" : ""}}`;
const css = [600, 700].flatMap((w) => [f(w, "latin-ext"), f(w, "latin")]).join("");
const sceny = JSON.parse(readFileSync("sceny.json")); const only = process.argv[2];
const b = await pw.chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(`<style>${css}body{margin:0}</style><div id=r style="position:relative;width:1600px;height:900px;overflow:hidden"></div><span style="font:600 9px Rajdhani">a</span><span style="font:700 9px Rajdhani">a</span>`); await p.addScriptTag({ path: "hud.js" });
for (const [sc, W] of Object.entries(sceny)) { const img = existsSync(`tlo/${sc}.png`) ? `tlo/${sc}.png` : "tlo/proba.png"; const src = `data:image/png;base64,${readFileSync(img).toString("base64")}`;
  for (const w of ["A","B","C","D"]) { if (only && only !== w) continue; await p.evaluate(async ([w, sc, W, src]) => { await document.fonts.ready; const r = document.getElementById("r"); r.innerHTML = `<img src="${src}" style="width:1600px;height:900px;position:absolute;object-fit:cover">` + rysuj(w, sc, W); await r.querySelector("img").decode(); }, [w, sc, W, src]); await p.screenshot({ path: `out/${w}-${sc}.png` }); } }
await b.close();
