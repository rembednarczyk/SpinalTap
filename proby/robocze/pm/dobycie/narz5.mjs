// node shoot.mjs build <worktree> <dist> | shoot <dist> <worktree> <shots.json> <outdir> [names...]
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
const [mode, a, b, ...rest] = process.argv.slice(2);
const W = "/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/";
if (mode === "build") {
  const req = createRequire(join(a, "tools/character-preview/package.json"));
  const { build } = await import(req.resolve("vite").replace(/index\.cjs$/, "dist/node/index.js"));
  await build({ configFile: false, root: join(W, "page"), base: "./", publicDir: false, logLevel: "error",
    resolve: { alias: [{ find: /^@babylonjs\/core$/, replacement: `${a}/packages/engine/node_modules/@babylonjs/core/index.js` }, { find: /^@seki\/(core|sim|engine|ui|narrative|persistence)$/, replacement: `${a}/packages/$1/src/index.ts` }, { find: "@seki/sim/map-tiles", replacement: `${a}/packages/sim/src/content/lublin/tiles.ts` }, { find: "@seki/sim/lublin", replacement: `${a}/packages/sim/src/content/lublin/index.ts` }, { find: "@rend", replacement: `${a}/packages/engine/src/renderer` }, { find: "@app", replacement: `${a}/packages/app/src` }] },
    build: { target: "es2022", outDir: b, emptyOutDir: true, minify: false, chunkSizeWarningLimit: 99999 } });
  console.log("ok", b); process.exit(0);
}
const [shotsFile, out, ...names] = rest;
const pub = join(b, "packages/app/public");
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm" };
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
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => window.kab, null, { timeout: 90000 });
  const shots = JSON.parse(readFileSync(shotsFile));
  for (const [n, s] of Object.entries(shots)) {
    if (names.length && !names.some((x) => n.startsWith(x))) continue;
    const t = Date.now();
    if (s.vm) { writeFileSync(join(out, n + ".json"), JSON.stringify(await pg.evaluate((q) => window.kab.vm(q), s))); console.log(n, "vm"); continue; }
    if (s.fpp) { const u = await pg.evaluate((q) => window.kab.fpp(q), s); writeFileSync(join(out, n + ".json"), JSON.stringify(u)); console.log(n, "fpp", u.length); continue; }
    if (s.trace) { const u = await pg.evaluate((q) => window.kab.trace(q), s); writeFileSync(join(out, n + ".json"), JSON.stringify(u)); console.log(n, "slad", Math.round((Date.now() - t) / 1000), "s"); continue; }
    mkdirSync(join(out, n), { recursive: true }); let q = 0; const every = s.total <= 24 ? s.total : 24;
    for (let f = 0; f < s.total; f += every) {
      const pics = await pg.evaluate(([a, b, c]) => window.kab.film(a, b, c), [s, f, Math.min(s.total, f + every)]);
      for (const u of pics) writeFileSync(join(out, n, String(s.keep[q++]).padStart(4, "0") + ".jpg"), Buffer.from(u.split(",")[1], "base64"));
    }
    console.log(n, q, "klatek", Math.round((Date.now() - t) / 1000), "s");
  }
} finally { await br.close(); srv.close(); }
