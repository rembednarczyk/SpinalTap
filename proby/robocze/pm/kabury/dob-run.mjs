// node sw.mjs <dist> <worktree> <shots> <shot> '<[{BELT:{..}}..]>' [katalog]: te same postacie przy kolejnych liczbach
import { createServer } from "node:http"; import { createRequire } from "node:module"; import { existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs"; import { join, extname } from "node:path";
const [a, b, f, names, list, out] = process.argv.slice(2); const pub = join(b, "packages/app/public");
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm" };
const srv = createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); const g = [join(a, u === "/" ? "index.html" : u), join(pub, u)].find((p) => existsSync(p) && statSync(p).isFile()); if (!g) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(g)] ?? "application/octet-stream" }); r.end(readFileSync(g)); });
await new Promise((d) => srv.listen(0, "127.0.0.1", d));
const { chromium } = createRequire(join(b, "package.json"))("@playwright/test");
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
if (out) mkdirSync(out, { recursive: true });
try { const pg = await br.newPage(); pg.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 300))); await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.kab, null, { timeout: 90000 });
  let k = 0;
  for (const B of JSON.parse(list)) { k++; console.log("##", JSON.stringify(B)); for (const name of names.split(",")) { const s = JSON.parse(readFileSync(f))[name];
    const u = await pg.evaluate(async ([q, B]) => { const T = globalThis.__T; globalThis.__T0 ??= JSON.parse(JSON.stringify(T)); for (const K in globalThis.__T0) Object.assign(T[K], JSON.parse(JSON.stringify(globalThis.__T0[K]))); delete T.LEG;
      for (const K in B) { if (typeof B[K] === "number") T[K] = B[K]; else for (const j in B[K]) { if (typeof B[K][j] === "object") Object.assign(T[K][j], B[K][j]); else T[K][j] = B[K][j]; } }
      window.kab.renderer.characters.kit.loadouts.gear.made = new WeakMap(); await window.kab.shot(q); const r = window.kab.renderer, out = []; const id = 1; const rig = r.characters.views.get(id).rig; const lo = r.characters.kit.loadouts; const st = lo.states.get(rig); const hol = st.stowage.holsterR;
 r.playEffect({ kind: "weapon", entityId: id, drawn: true }); let was = rig.drawn;
 for (let i = 0; i < 60; i++) { r.updateTransform(id, { position: { x: q.figs[0].at[0], y: 0, z: 0 }, yaw: q.figs[0].yaw, pitch: 0, speed: 0 }); r.frame(1 / 60); const hip = st.mounted.hip?.node.isEnabled(); const h = rig.gunHand ?? rig.grip; h.computeWorldMatrix(true); hol.computeWorldMatrix(true); const grip = st.mounted.hand?.node ?? h; grip.computeWorldMatrix?.(true); out.push([+rig.drawn.toFixed(2), Math.round(1000 * h.getAbsolutePosition().subtract(hol.getAbsolutePosition()).length()), h.getAbsolutePosition().subtract(hol.getAbsolutePosition()).asArray().map((x) => Math.round(x * 1000)).join()]); }
 console.log(JSON.stringify(out.filter((o,i)=>i<50&&i%2==0))); return out.filter((o) => o[0] > 0.2 && o[0] < 0.9); }, [s, B]); console.log(JSON.stringify(u)); continue;
    if (out) writeFileSync(join(out, `${name}-${k}.png`), Buffer.from(u.slice(u.indexOf(",") + 1), "base64"));
    if (!process.env.BEZ) { const R = await pg.evaluate(() => window.kab.measure());
    R.forEach((r, i) => console.log(name, s.figs[i].n ?? i, "dense", r.dense, "| bron", JSON.stringify(r.gun), "wl", r.back?.hair, "| ostrze", JSON.stringify(r.sheath), "| kab", JSON.stringify(r.pist), "| tr", r.tris, "| nisko", r.low.length, r.low.slice(0, 4).join(" "), process.env.TM ? r.ntri + " " + r.tm : "")); } } }
} finally { await br.close(); srv.close(); }
