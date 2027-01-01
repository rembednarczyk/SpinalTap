// node lalka.mjs <jakość>: lalka w ekwipunku i Seki w grze, dziś, po i po z ?shading=dawne
import { writeFileSync } from "node:fs";
const { openGame } = await import(process.env.ZDJECIA_LIB);
const [q] = process.argv.slice(2);
for (const [jak, dist, par] of [["przed", process.env.DIST_PRZED, ""], ["po", process.env.DIST_PO, ""], ["dawne", process.env.DIST_PO, "&shading=dawne"]]) {
  const g = await openGame(dist, `weather=clear&crowd=off&traffic=off&quality=${q}${par}`, 13, [1280, 720]), page = g.page;
  await page.keyboard.press("KeyI"); await page.waitForSelector('[data-testid="character-screen"]', { timeout: 60000 });
  const koniec = Date.now() + 200000; let st = null;
  while (Date.now() < koniec) { st = await page.evaluate(() => window.__seki.preview()); if (st?.dressed && st.renders > 6) break; await page.evaluate(() => { const s = window.__seki; s.session.render?.(1); return new Promise((r) => requestAnimationFrame(() => r())); }); }
  await new Promise((r) => setTimeout(r, 4000));
  writeFileSync(`${process.env.OUT}/${jak}-${q}-lalka.png`, await page.screenshot({ timeout: 120000 }));
  console.log(jak, q, JSON.stringify(st).slice(0, 200)); await g.stop();
}
