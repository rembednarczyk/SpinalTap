// node wgrze.mjs <dist> <plik.json> <cast,cast..> <par...>: nowe postacie dochodza w trakcie gry (petla gry chodzi, nie kroki)
import { writeFileSync } from "node:fs";
const { serve, LAUNCH_ARGS, chromium } = await import("/home/user/SpinalTap/.claude/worktrees/cien-c4/tools/zdjecia/src/game.ts");
const [dist, plik, casts, ...pary] = process.argv.slice(2), out = [];
for (const par of pary) {
  const site = await serve(dist), b = await chromium.launch({ args: LAUNCH_ARGS }), page = await b.newPage({ viewport: { width: 320, height: 180 } });
  page.on("pageerror", (e) => console.log("[błąd]", e.message));
  await page.addInitScript(() => { window.__dl = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dl.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); });
  await page.goto(`${site.url}?seed=3&quality=low&weather=clear&crowd=off&traffic=off&audio=off&${par}`);
  await page.evaluate(async () => { for (const n of ["New Game", "Start"]) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 300000 });
  await page.waitForTimeout(8000);
  const wynik = [];
  for (const cast of casts.split(",")) wynik.push(await page.evaluate(async (cast) => {
    const s = window.__seki, p = s.state().player, w = s.session.sim.world, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    const k0 = (window.__kawalki ?? []).length, c0 = (window.__calosc ?? []).length, t0 = performance.now(), d0 = s.dressed(); let last = t0, naj = 0;
    const x = p.x + 1.2, z = p.z + 1, pos = { x, y: p.y, z };
    w.add({ id: (window.__id = (window.__id ?? 4400000) + 1), position: pos, prevPosition: { ...pos }, yaw: 0, prevYaw: 0, pitch: 0, body: { radius: 0.38, height: 1.8 }, view: { kind: "npc", preset: "civilian", ...(isNaN(+cast) ? { cast } : { look: +cast }) }, faction: "civilians", velocity: { x: 0, y: 0, z: 0 } });
    await kl(); await kl(); const koniec = performance.now() + 40000;
    const fr = []; while (performance.now() < koniec && (performance.now() - t0 < 3000 || s.modelsLoading() > 0)) { await kl(); const n = performance.now(); fr.push(Math.round(n - last)); naj = Math.max(naj, n - last); last = n; }
    const ka = (window.__kawalki ?? []).slice(k0), ca = (window.__calosc ?? []).slice(c0);
    return { cast, ubrany: s.dressed() - d0, ms: Math.round(performance.now() - t0), najKlatka: Math.round(naj), med: fr.sort((a, b) => a - b)[fr.length >> 1], calosc: ca.map((c) => c[1]), kawalkow: ka.length, suma: +ka.reduce((a, c) => a + c[1], 0).toFixed(1), najKawalek: Math.max(0, ...ka.map((c) => c[1])), slice: ka[0]?.[2], najZadanie: Math.max(0, ...window.__dl.filter(([t]) => t >= t0).map(([, d]) => d)) };
  }, cast));
  const start = await page.evaluate(() => window.__calosc ?? []);
  out.push({ par, start, wynik }); console.log(par, "przy starcie calosc ms:", start.map((c) => c[1]).join(" ")); for (const r of wynik) console.log("  ", JSON.stringify(r));
  await b.close(); site.stop(); writeFileSync(plik, JSON.stringify(out, null, 1));
}
