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
mkdirSync(out, { recursive: true });
const s = await serwer(dist);
const zapisz = (png, n) => writeFileSync(`${out}/${n}.png`, Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
for (const g of co.split(",")) {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--disable-gpu-watchdog"] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on("pageerror", (e) => console.log("[błąd strony]", e.message));
    await p.addInitScript(() => {
      globalThis.__dt = 0;
      let r = 1; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
    });
    const t0 = Date.now();
    if (g === "ref") {
      await p.goto(s.url + "?reference"); await p.waitForFunction(() => window.__seki?.still, null, { timeout: 500000, polling: 300 });
      zapisz(await p.evaluate(() => window.__seki.capture()), "reference-m0"); console.log("ref", ((Date.now() - t0) / 1000).toFixed(0), "s"); continue;
    }
    const [par, lista] = GRY[g];
    await p.goto(`${s.url}?seed=3&${par}`);
    await p.evaluate(async () => { for (const n of ["New Game", "Start"]) for (;;) { const x = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((e) => e.textContent?.trim() === n && !e.disabled); if (x) { x.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
    await p.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 400000, polling: 200 });
    await p.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
    console.log(g, "rozruch", ((Date.now() - t0) / 1000).toFixed(0), "s");
    if (TESTY[g]) {
      const [n, f, arg] = TESTY[g], shot = await p.evaluate(`(${f})(${JSON.stringify(arg)})`);
      if (!shot || shot.error) throw new Error(shot?.error ?? "brak kadru");
      zapisz(shot.first ?? shot.png, n); console.log(n, ((Date.now() - t0) / 1000).toFixed(0), "s");
    }
    for (const [h, n] of lista) {
      const png = await p.evaluate(async ({ h, k }) => {
        const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
        s.teleport(k.seki.x, k.seki.z, k.seki.yaw); s.jump({ clock: { seconds: h * 3600 } }); s.step(1);
        s.view(k.oko, k.cel);
        const klatki = async (n) => { const od = s.frames(); while (s.frames() < od + n) await kl(); };
        // Bez czasu, aż wszystko się wczyta; potem zawsze tyle samo klatek z czasem, więc fazy migotania są te same; koniec bez czasu.
        await klatki(8); while (s.modelsLoading() !== 0) await kl(); await klatki(4);
        globalThis.__dt = 100; await klatki(12); globalThis.__dt = 0;
        let i = 0; while (!(s.citySettled() && s.modelsLoading() === 0) && i++ < 40) await klatki(1);
        await klatki(2);
        if (!s.citySettled()) throw new Error("miasto nie stanęło");
        return s.capture();
      }, { h, k: K[n] });
      zapisz(png, `${n}-${h}`); console.log(n, h, ((Date.now() - t0) / 1000).toFixed(0), "s");
    }
  } finally { await b.close(); }
}
s.stop(); console.log("KONIEC, czas wpięty:", wpiete);
