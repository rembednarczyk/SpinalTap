// node film.mjs <worktree z tools/zdjecia> <dist> <katalog> <plan.json>
// plan: [{syt, view, od, do, co}] kroki symulacji; klatki przyciskiem „krok” panelu areny.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const [wt, dist, out, planFile] = process.argv.slice(2);
const { openArena } = await import(`${wt}/tools/zdjecia/src/pasek.ts`);
const plan = JSON.parse(readFileSync(planFile, "utf8"));
mkdirSync(out, { recursive: true });
const H = 640; const KL=[85,86,87,88,91,96];
const t0 = Date.now();
const { page, stop } = await openArena(dist, "quality=high", plan[0].syt, [1056, H]);
try {
  await page.addStyleTag({ content: `[data-arena="top"],[data-arena="bottom"]{opacity:0!important}` });
  for (const { syt, view, od, do: end, co = 1 } of plan) {
    const wide = await page.evaluate((s) => window.__arena.aspect(s), syt);
    await page.setViewportSize({ width: Math.min(1056, Math.round((H * wide) / 2) * 2), height: H });
    await page.evaluate((s) => window.__arena.open(s, { hour: 13 }), syt);
    await page.evaluate((v) => {
      const b = document.querySelector('[data-arena="view"]');
      const want = v === "przod" ? /prz|front/i : /bok|side/i;
      for (let i = 0; i < 3 && !want.test(b.textContent); i++) b.click();
    }, view);
    const press = () => page.evaluate(() => document.querySelector('[data-arena="step"]').click());
    for (let k = 1; k <= end; k++) {
      await press();
      if (!KL.includes(k)) continue;
      const url = await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => { document.querySelector('[data-arena="view"]'); ok(null); })));
      await page.screenshot({ path: `${out}/${syt}-${view}-${String(k).padStart(4, "0")}.png` });
    }
    console.log(syt, view, Math.round((Date.now() - t0) / 1000), "s", await page.evaluate(() => document.querySelector('[data-arena="time"]').textContent + " " + document.querySelector('[data-arena="view"]').textContent));
  }
} finally { await stop(); }
