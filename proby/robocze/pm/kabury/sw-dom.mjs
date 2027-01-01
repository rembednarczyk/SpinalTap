// node sw.mjs <dist> <worktree> <shots> <shot> '<[{BELT:{..}}..]>' [katalog]: te same postacie przy kolejnych liczbach
import { createServer } from "node:http"; import { createRequire } from "node:module"; import { existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs"; import { join, extname } from "node:path";
const [a, b, f, names, list, out] = process.argv.slice(2); const pub = join(b, "packages/app/public");
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm" };
const srv = createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); const g = [join(a, u === "/" ? "index.html" : u), join(pub, u)].find((p) => existsSync(p) && statSync(p).isFile()); if (!g) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(g)] ?? "application/octet-stream" }); r.end(readFileSync(g)); });
await new Promise((d) => srv.listen(0, "127.0.0.1", d));
const { chromium } = createRequire(join(b, "package.json"))("@playwright/test");
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
if (out) mkdirSync(out, { recursive: true });
try { const pg = await br.newPage(); pg.on("console", (m) => { if (/^MK/.test(m.text())) console.log(m.text()); }); pg.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 300))); await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.kab, null, { timeout: 90000 });
  let k = 0;
  for (const B of JSON.parse(list)) { k++; console.log("##", JSON.stringify(B)); for (const name of names.split(",")) { const s = JSON.parse(readFileSync(f))[name];
    const u = await pg.evaluate(async ([q, B]) => { const T = globalThis.__T; globalThis.__T0 ??= JSON.parse(JSON.stringify(T)); for (const K in globalThis.__T0) Object.assign(T[K], JSON.parse(JSON.stringify(globalThis.__T0[K]))); delete T.LEG;
      for (const K in B) { if (typeof B[K] === "number") T[K] = B[K]; else for (const j in B[K]) { if (typeof B[K][j] === "object") Object.assign(T[K][j], B[K][j]); else T[K][j] = B[K][j]; } }
      window.kab.renderer.characters.kit.loadouts.gear.made = new WeakMap(); return window.kab.shot(q); }, [s, B]);
    if (out) writeFileSync(join(out, `${name}-${k}.png`), Buffer.from(u.slice(u.indexOf(",") + 1), "base64"));
    if (!process.env.BEZ) { const R = await pg.evaluate(() => window.kab.measure());
    R.forEach((r, i) => console.log(name, s.figs[i].n ?? i, "dense", r.dense, "| bron", JSON.stringify(r.gun), "wl", r.back?.hair, "| pal", JSON.stringify(r.bat), "| ostrze", JSON.stringify(r.sheath), "| kab", JSON.stringify(r.pist), "| tr", r.tris, "| nisko", r.low.length, r.low.slice(0, 4).map((x)=>x.split("@")[0]).join(" "), process.env.TM ? r.ntri + " " + r.tm : "")); } } }
} finally { await br.close(); srv.close(); }
