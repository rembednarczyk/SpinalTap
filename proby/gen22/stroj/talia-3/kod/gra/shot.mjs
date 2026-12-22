// node shot.mjs <plik.glb|.vrm> [--scale S] [--out KAT] [--quality high|medium|low] [--sheets a,b] [--entry JSON]
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, extname, join } from "node:path";
import { createRequire } from "node:module";
import { sheets, far } from "./sheets.mjs";
const { chromium } = createRequire("/home/user/SpinalTap/package.json")("@playwright/test");
const a = process.argv.slice(2);
const opt = (n, d) => (a.includes(`--${n}`) ? a[a.indexOf(`--${n}`) + 1] : d);
const T0 = performance.now(); const times = {};
const model = resolve(a[0]); const out = resolve(opt("out", "../arkusze")); mkdirSync(out, { recursive: true });
const dist = process.env.DIST; const pub = "/home/user/SpinalTap/packages/app/public/";
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };
const srv = createServer((q, s) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const f = p.startsWith("/mori.glb") ? resolve(opt("mori", "")) : p.startsWith("/badany") ? model : p.startsWith("/gra/") ? join(pub, p.slice(5)) : p.startsWith("/map/") || p.startsWith("/garments/") ? join(pub, p) : join(dist, p === "/" ? "index.html" : p);
  if (!existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "content-type": mime[extname(f)] ?? "application/octet-stream" }); s.end(readFileSync(f));
}).listen(0, "127.0.0.1");
await new Promise((r) => srv.once("listening", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const man = JSON.parse(readFileSync(pub + "models/manifest.json", "utf8"));
const abs = (e) => ({ ...e, url: `${base}/gra/models/${e.url}` });
const entry = { url: `${base}/badany${extname(model)}`, scale: Number(opt("scale", "1")), ...JSON.parse(opt("entry", "{}")) };
const MORI = opt("mori", ""); const cast = { mori: MORI ? { url: `${base}/mori.glb`, ...JSON.parse(opt("morientry", "{}")) } : abs(man.cast.mori), kaito: abs(man.cast.kaito), ume: abs(man.cast.ume), genzo: abs(man.cast.genzo), kurosawa: abs(man.cast.kurosawa) };
const manifest = { heroine: { ...man.heroine, ...entry, scale: man.heroine.scale }, cast };
const chosen = opt("sheets", Object.keys(sheets).filter((s) => s !== "szybki").join(",")).split(",");
const need = chosen.some((s) => sheets[s].obs) ? ["heroine", "mori", "kaito", "ume", "genzo", "kurosawa"] : chosen.some((s) => sheets[s].mori) ? ["mori", "heroine"] : ["heroine"];
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
try {
  const page = await br.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("console", (m) => { if (["warning", "error"].includes(m.type())) errors.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message));
  await page.goto(`${base}/?quality=${opt("quality", "high")}`);
  await page.waitForFunction(() => window.__podglad?.ready, null, { timeout: 45000 });
  times.strona_s = (performance.now() - T0) / 1000;
  let t = performance.now();
  const info = await page.evaluate(([m, k]) => window.__podglad.load(m, k), [manifest, need]);
  times.modele_s = (performance.now() - t) / 1000; if (opt("look", "")) await page.evaluate((l) => window.__cien.set(l), opt("look", ""));
  for (const pass of a.includes("--drugi") ? [0, 1] : [0]) {
  if (pass) {
    t = performance.now(); times.pierwszy_s = (t - T0) / 1000;
    const again = { heroine: manifest.heroine, cast: { ...cast, mori: { ...entry, url: entry.url + "?v=2" } } };
    await page.evaluate(([m, k]) => window.__podglad.load(m, k), [again, need]);
    times.modele_drugi_s = (performance.now() - t) / 1000;
  }
  for (const s of chosen) {
    t = performance.now();
    const list = s === "odleglosci" ? far : [sheets[s]];
    for (const [i, x] of list.entries()) {
      const png = await page.evaluate((x) => window.__podglad.sheet(x), x);
      writeFileSync(join(out, `${s}${list.length > 1 ? "-" + (i + 1) : ""}${pass ? "-2" : ""}.png`), Buffer.from(png.split(",")[1], "base64"));
    }
    times[s + "_s" + (pass ? "_drugi" : "")] = +((performance.now() - t) / 1000).toFixed(2);
  }
  }
  times.razem_s = (performance.now() - T0) / 1000;
  const rep = { model, info, times, log: await page.evaluate(() => window.__podglad.log), errors: [...new Set(errors)].slice(0, 120) };
  writeFileSync(join(out, "raport.json"), JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep, null, 1));
} catch (e) { console.log("BLAD", e.message, errors); process.exitCode = 1;
} finally { await br.close(); srv.close(); }
