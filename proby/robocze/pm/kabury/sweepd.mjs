// node sweep.mjs <dist> <worktree> <shots.json> <shot name> '<json list of BACK>'
import { createServer } from "node:http"; import { createRequire } from "node:module"; import { existsSync, readFileSync, statSync } from "node:fs"; import { join, extname } from "node:path";
const [a, b, f, name, list] = process.argv.slice(2); const pub = join(b, "packages/app/public");
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm" };
const srv = createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); const g = [join(a, u === "/" ? "index.html" : u), join(pub, u)].find((p) => existsSync(p) && statSync(p).isFile()); if (!g) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(g)] ?? "application/octet-stream" }); r.end(readFileSync(g)); });
await new Promise((d) => srv.listen(0, "127.0.0.1", d));
const { chromium } = createRequire(join(b, "package.json"))("@playwright/test");
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try { const pg = await br.newPage(); pg.on("console", (m) => m.text().startsWith("D ") && console.log(m.text())); pg.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 300))); await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.kab, null, { timeout: 90000 });
  const s = JSON.parse(readFileSync(f))[name]; s.figs = (process.env.POZY ? [{}, { speed: 4.5 }, { crouch: 1 }] : [{}]).map((p, i) => ({ ...s.figs[0], ...p, yaw: 0, at: [i * 2, 0, 0] })); s.w = 64; s.h = 64; s.steps = 30;
  for (const B of JSON.parse(list)) { const R = await pg.evaluate(async ([q, B]) => { if (B.CH) { globalThis.__CH.splice(0, 9, ...B.CH); } Object.assign(globalThis.__BACK ??= {}, B); window.kab.renderer.characters.kit.loadouts.gear.made = new WeakMap(); await window.kab.shot(q); globalThis.__D=[]; const r = window.kab.measure(); console.error("D " + JSON.stringify(globalThis.__D.slice(0,9))); return r; }, [s, B]);
    console.log(JSON.stringify(B)); for (const r of R) console.log("   ostrze", JSON.stringify(r.sheath), "wl", r.melee?.hair, "| dluga", JSON.stringify(r.gun), "wl", r.back?.hair, "| pas", JSON.stringify(r.gap), process.env.BAD ? JSON.stringify(r.bad) : ""); }
} finally { await br.close(); srv.close(); }
