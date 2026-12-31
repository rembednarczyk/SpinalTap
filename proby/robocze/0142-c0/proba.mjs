// node staly.mjs <dist> <katalog> <co,...>: kadry gry ze stałym zegarem strony, żeby migotanie szyldów i drony stały w tej samej chwili w każdym biegu.
import { createRequire } from "node:module"; import { execSync } from "node:child_process"; import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http"; import { existsSync, statSync } from "node:fs"; import { extname, join } from "node:path";
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const DT = "getDeltaTime(){return this._deltaTime}"; let wpiete = 0;
const serwer = (dist) => new Promise((ok) => { const s = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = join(dist, p === "/" ? "index.html" : p); if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } let d = readFileSync(f); if (p.endsWith(".js") && d.includes(DT)) { d = Buffer.from(d.toString().replace(DT, "getDeltaTime(){return globalThis.__dt??this._deltaTime}")); wpiete++; } r.writeHead(200, { "content-type": T[extname(f)] ?? "application/octet-stream" }); r.end(d); }); s.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${s.address().port}/`, stop: () => s.close() })); });
const { chromium } = createRequire(execSync("npm root -g").toString().trim() + "/x.js")("playwright");
const [dist, out, co] = process.argv.slice(2), K = JSON.parse(readFileSync(new URL("./kadry.json", import.meta.url), "utf8"));
import { stripTypeScriptTypes } from "node:module";
const SPEC = readFileSync("/home/user/SpinalTap/.claude/worktrees/cien/e2e/npr-perf.spec.ts", "utf8");
/** Treść `page.evaluate` testu migawki, z czekaniem o stałej liczbie klatek w miejsce czekania na zegar. */
const zTestu = (tytul, zamien) => {
  let c = SPEC.slice(SPEC.indexOf(`test("${tytul}"`)); c = c.slice(c.indexOf("page.evaluate(") + 14);
  c = c.slice(0, c.search(/\n    \}(, NIGHT_CAR)?\);/)) + "\n    }";
  for (const [a, b] of zamien) { if (!c.includes(a)) throw new Error("brak w teście: " + a); c = c.replace(a, b); }
  return stripTypeScriptTypes("(" + c + ")").trim();
};
const USTAW = `const klatki = async (n) => { const od = s.frames(); while (s.frames() < od + n) await frame(); };
  await klatki(8); while (s.modelsLoading() !== 0) await frame(); await klatki(4); globalThis.__dt = 100; await klatki(12); globalThis.__dt = 0;
  for (let i = 0; i < 40 && !s.citySettled(); i++) await klatki(1); await klatki(2);`;
const TESTY = {
  targ: ["market-shopper-bag", zTestu("a shopper with her bag matches the approved snapshot", [["while (!(s.frames!() > from && s.citySettled())) await frame();", USTAW]]), null],
  noc: ["noc-reflektory", zTestu("the avenue's traffic at night matches the approved snapshot", [["while (!(s.frames!() > from && s.citySettled())) {", USTAW + " while (false) {"]]), new Function("return " + SPEC.match(/NIGHT_CAR = (\{[^}]*\})/)[1])()],
};
const GRY = {
  targ: ["models=off", []], noc: ["models=off", []],
  nadb: ["weather=clear&look=full,elewacje&models=off", [[22, "nadbudowy"]]],
  post: ["weather=clear&look=full,elewacje,postacie", [[22, "seki"], [22, "ulica"], [13, "seki"], [13, "ulica"]]],
};
for(const k in TESTY){new Function("return "+TESTY[k][1]);console.log(k,TESTY[k][1].slice(0,60),TESTY[k][2])}