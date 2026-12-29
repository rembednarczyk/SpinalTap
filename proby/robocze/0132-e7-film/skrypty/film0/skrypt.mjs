// film-ci.mjs film <od> <do> | telefon : klatki rozmowy z Morim, dojście kamerą, rozmowa, koniec i cisza
import { mkdirSync } from "node:fs";
const { serve, chromium } = await import(process.env.ZDJECIA_LIB);
const [tryb, od = "0", doo = "0"] = process.argv.slice(2);
const out = `${process.env.OUT}`; mkdirSync(out, { recursive: true });
const tel = tryb === "telefon";
const s = await serve(process.env.DIST_PO), b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--disable-gpu-watchdog"] });
const page = await b.newPage({ viewport: tel ? { width: 1833, height: 616 } : { width: 1280, height: 720 }, ...(tel ? { hasTouch: true, isMobile: true } : {}) });
page.on("pageerror", (e) => console.log("[błąd]", e.message)); page.setDefaultTimeout(300000);
await page.goto(`${s.url}?seed=3&wake=on&weather=clear&crowd=off&traffic=off&look=full`);
await page.evaluate(async () => { for (const n of ["New Game", "Start"]) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === "playing");
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); });
const osiadl = () => page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); });
const klatka = () => page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (s.frames() <= od) await new Promise((r) => requestAnimationFrame(() => r())); });
const krok = (n) => page.evaluate((n) => window.__seki.step(n), n);
const dalej = () => page.evaluate(() => document.querySelector('[data-testid="dialogue-next"]')?.click());
const mori = await page.evaluate(() => { const e = window.__seki.session.sim.world.entities.find((e) => e.key === "mori"); return { p: { ...(e.position ?? e.transform?.position) }, yaw: e.yaw ?? e.transform?.yaw }; });
await osiadl();
const cam = async (dist, bok, oczy, cel) => { await page.evaluate(([m, dist, bok, oczy, cel]) => { const a = m.yaw + bok; window.__seki.view({ x: m.p.x + Math.sin(a) * dist, y: m.p.y + oczy, z: m.p.z + Math.cos(a) * dist }, { x: m.p.x, y: m.p.y + cel, z: m.p.z }); }, [mori, dist, bok, oczy, cel]); await krok(1); };
let i0 = 0; for (; i0 < 2400; i0 += 15) { await krok(15); if (await page.evaluate(() => window.__seki.state().dialogue)) break; }
console.log("rozmowa po", i0);
if (tel) {
  for (let i = 0; i < 2; i++) { await dalej(); await krok(4); }
  await krok(20); await osiadl(); await page.screenshot({ path: `${out}/rozmowa.png` });
} else {
  const lerp = (a, b, k) => a + (b - a) * k;
  for (let i = 0; i < +doo; i++) {
    const k = Math.min(1, i / 30), e = k * k * (3 - 2 * k);
    if (i <= 31) await cam(lerp(4.2, 1.15, e), lerp(0.55, 0.3, e), 1.6, lerp(1.15, 1.5, e));
    if (i === 32 || i === 62) await dalej();
    if (i === 100) { for (let j = 0; j < 60 && await page.evaluate(() => !!window.__seki.state().dialogue); j++) { await page.evaluate(() => (document.querySelector('[data-testid="dialogue-next"]') ?? [...document.querySelectorAll('[data-testid="dialogue"] button')].at(-1))?.click()); await krok(1); } console.log("rozmowa skończona", await page.evaluate(() => !window.__seki.state().dialogue)); }
    await krok(6); if (i < +od) continue; if (i === +od) await osiadl(); else await klatka(); await page.screenshot({ path: `${out}/f${String(i).padStart(3, "0")}.jpg`, type: "jpeg", quality: 90 });
  }
}
console.log("gotowe", tryb, od, doo); await b.close(); s.stop(); process.exit(0);
