// Pelna gra z podmienionym silnikiem w jednej stronie; polecenia przez POST na porcie (+process.argv[3] + 1) (cialo: JS z page, save, sleep).
import { createServer } from "node:http"; import { readFileSync, writeFileSync, existsSync } from "node:fs"; import { extname, join } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/SpinalTap/package.json")("@playwright/test");
const C = "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/cien"; const dist = C + "/" + process.argv[2], pub = "/home/user/SpinalTap/packages/app/public";
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2" };
const srv = createServer((q, s) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (p === "/models/proba.json") { const man = JSON.parse(readFileSync(pub + "/models/manifest.json", "utf8")); man.cast.mori = { url: "mori-b.vrm", scale: 1.03 }; s.writeHead(200, { "content-type": "application/json" }); return s.end(JSON.stringify(man)); }
  const f = p === "/models/mori-b.vrm" ? C + "/mori-b.vrm" : [join(dist, p === "/" ? "index.html" : p), join(pub, p)].find(existsSync);
  if (!f) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": mime[extname(f)] ?? "application/octet-stream" }); s.end(readFileSync(f)); }).listen((+process.argv[3]), "127.0.0.1");
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let page = await br.newPage({ viewport: { width: 960, height: 540 } });
const errs = []; page.on("pageerror", (e) => errs.push("PAGE " + e.message.slice(0, 400))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 1500)); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const save = (name, url) => writeFileSync("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/kontrola-cien/" + name, Buffer.from(url.split(",")[1], "base64"));
const F = Object.getPrototypeOf(async function () {}).constructor;
createServer((q, s) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", async () => { const t = Date.now(); errs.length = 0; let r; try { r = await new F("page", "save", "sleep", "base", "createRequire", b)(page, save, sleep, `http://127.0.0.1:${process.argv[3]}`, createRequire); } catch (e) { r = "BLAD " + e.message.slice(0, 1500); }
  s.end(JSON.stringify({ r, s: (Date.now() - t) / 1000, errs: [...new Set(errs)].slice(0, 5) }, null, 1)); if (b === "koniec") { await br.close(); process.exit(0); } }); }).listen((+process.argv[3] + 1), "127.0.0.1");
console.log("gotowe", process.pid);
