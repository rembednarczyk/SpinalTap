// node shoot.mjs build <worktree> <dist> | shoot <dist> <worktree> <shots.json> <outdir> [names...]
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
const [mode, a, b, ...rest] = process.argv.slice(2);
const W = new URL(".", import.meta.url).pathname;
if (mode === "build") {
  const req = createRequire(join(a, "tools/character-preview/package.json"));
  const { build } = await import(req.resolve("vite").replace(/index\.cjs$/, "dist/node/index.js"));
  await build({ configFile: false, root: join(W, "page"), base: "./", publicDir: false, logLevel: "error",
    resolve: { alias: [{ find: /^@seki\/(core|sim|engine|ui|narrative|persistence)$/, replacement: `${a}/packages/$1/src/index.ts` }, { find: "@seki/sim/map-tiles", replacement: `${a}/packages/sim/src/content/lublin/tiles.ts` }, { find: "@seki/sim/lublin", replacement: `${a}/packages/sim/src/content/lublin/index.ts` }, { find: "@app", replacement: `${a}/packages/app/src` }] },
    build: { target: "es2022", outDir: b, emptyOutDir: true, minify: false, chunkSizeWarningLimit: 99999 } });
  console.log("ok", b); process.exit(0);
}
const [shotsFile, out, ...names] = rest;
const pub = join(b, "packages/app/public");
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".glb": "model/gltf-binary", ".wasm": "application/wasm" };
const srv = createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname); const f = [join(a, u === "/" ? "index.html" : u), join(pub, u)].find((p) => existsSync(p) && statSync(p).isFile()); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(f)] ?? "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((d) => srv.listen(0, "127.0.0.1", d));
const req = createRequire(join(b, "package.json"));
const { chromium } = req("@playwright/test");
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
mkdirSync(out, { recursive: true });
try {
  const pg = await br.newPage({ viewport: { width: 1400, height: 800 } });
  const seen = new Set(); pg.on("console", (m) => { if (m.type() === "error" && !seen.has(m.text())) { seen.add(m.text()); if (seen.size < 8) console.log("con:", m.text().slice(0, 300)); } });
  pg.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 400)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${process.env.QS ?? ""}`); await pg.waitForFunction(() => window.kab, null, { timeout: 90000 });
  if (process.env.ALL) await pg.evaluate(() => { globalThis.__ALL = 1; }); const shots = JSON.parse(readFileSync(shotsFile));
  for (const [n, s] of Object.entries(shots)) { if (names.length && !names.includes(n)) continue; const t = Date.now(); const u = await pg.evaluate((q) => window.kab.shot(q), s); writeFileSync(join(out, `${n}.png`), Buffer.from(u.slice(u.indexOf(",") + 1), "base64")); writeFileSync(join(out,n+'.json'),await pg.evaluate(()=>{const sc=kab.stage.scene,A=(x)=>x?Array.from(x):null,o=[];for(const m of sc.meshes){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;o.push({name:m.name,vis:m.isVisible,mat:m.material?.name,w:A(m.getWorldMatrix().m),T:A(m.skeleton.getTransformMatrices(m)),bones:m.skeleton.bones.map(b=>b.name),at:A(m.getVerticesData('position')),bi:A(m.getVerticesData('matricesIndices')),bw:A(m.getVerticesData('matricesWeights')),ix:A(m.getIndices()),sub:[]});}return JSON.stringify({vp:A(sc.getTransformMatrix().m),cam:A(sc.activeCamera.globalPosition.asArray()),meshes:o});}));console.log(n, Date.now() - t, "ms", JSON.stringify(await pg.evaluate(() => window.kab.stats()))); if (process.env.MIARA) for (const m of await pg.evaluate(() => window.kab.measure())) console.log("  ", JSON.stringify(m)); if (process.env.PX) for (const q of process.env.PX.split(" ")) { console.log("   PX", q); for (const m of await pg.evaluate(([i, x, y]) => window.kab.through(i, x, y), q.split(",").map(Number))) console.log("     ", m); } if (process.env.ALL) for (const m of await pg.evaluate(() => globalThis.__HITS)) console.log("   H", m); }
} finally { await br.close(); srv.close(); }
