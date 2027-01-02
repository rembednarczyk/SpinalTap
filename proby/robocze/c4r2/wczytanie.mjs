// node wczytanie.mjs <dist> <plik.json> <par...>: najdluzsze zadania glownego watku po starcie gry (dociaganie plikow postaci) i gdy dochodza nowe postacie
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { serve, LAUNCH_ARGS, chromium } = await import("/home/user/SpinalTap/.claude/worktrees/cien-c4/tools/zdjecia/src/game.ts");
const [dist, plik, ...pary] = process.argv.slice(2); const out = [];
for (const par of pary) {
  const site = await serve(dist), b = await chromium.launch({ args: LAUNCH_ARGS }), page = await b.newPage({ viewport: { width: 320, height: 180 } });
  await page.addInitScript(() => { window.__dl = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dl.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
    window.__pl = []; const o = window.fetch; window.fetch = async (...a) => { const r = await o(...a), u = String(a[0]?.url ?? a[0]); if (/\.(vrm|glb)/.test(u)) window.__pl.push([Math.round(performance.now()), u.split("/").pop().split("?")[0]]); return r; }; });
  await page.goto(`${site.url}?seed=3&quality=low&weather=clear&crowd=off&traffic=off&audio=off&${par}`);
  await page.evaluate(async () => { for (const n of ["New Game", "Start"]) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 300000 });
  const t0 = await page.evaluate(() => performance.now());
  await page.waitForTimeout(45000);
  const r = await page.evaluate(() => ({ dl: window.__dl, pl: window.__pl, fr: window.__seki.frames() }));
  const gra = r.dl.filter(([t]) => t >= t0), start = r.dl.filter(([t]) => t < t0), suma = (l) => l.reduce((s, [, d]) => s + d, 0), top = (l) => l.map(([, d]) => d).sort((x, y) => y - x).slice(0, 15);
  out.push({ par, t0: Math.round(t0), klatek: r.fr, start: { suma: suma(start), top: top(start) }, gra: { n: gra.length, suma: suma(gra), top: top(gra), lista: gra }, pliki: r.pl });
  console.log(par, "start", Math.round(t0), "ms; gra", gra.length, suma(gra), top(gra).join(" "), "| start", suma(start), top(start).join(" "), "| plikow po starcie", r.pl.filter(([t]) => t >= t0).length, "z", r.pl.length, "klatek", r.fr);
  await b.close(); site.stop(); writeFileSync(plik, JSON.stringify(out, null, 1));
}
