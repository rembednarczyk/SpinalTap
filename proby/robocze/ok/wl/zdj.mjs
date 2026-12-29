// node zdj.mjs <dist> <look> <low|high> <katalog> <szer> <wys> <pogoda> <kadr@sekunda_świata[@x]>,...   sekunda świata: 60 na godzinę gry (22:00 = 1320)
import { gra, kadr } from "/tmp/claude-0/s/999399459739/scratchpad/pm/p4/robocze/lib.mjs";
import { C } from './kam.mjs';
const [dist, look, jak, kat, w, h, pog, lista] = process.argv.slice(2);
import { existsSync } from 'node:fs';
const l = lista.split(',').filter((x) => { const [k, s] = x.split('@'); return !existsSync(`${kat}/${k}-${s}.png`); }); if (!l.length) process.exit(0); if (l.length > 6) process.exit(2);
const g = await gra(dist, `weather=${pog}&look=${look}&crowd=off&traffic=off${jak === 'low' ? '&quality=low' : ''}`, { godzina: +l[0].split('@')[1] / 60, w: +w, h: +h });
try {
  await g.page.evaluate(async () => { const s = window.__seki; s.teleport(315, -84, 0); s.step(1); for (let i = 0; i < 400 && !s.citySettled(); i++) await new Promise((r) => requestAnimationFrame(r)); });
  for (const x of l) {
    const [k, s] = x.split('@'), t = Date.now();
    await g.page.evaluate((s) => { const q = window.__seki; q.jump({ clock: { seconds: s * 60 } }); q.step(1); }, +s);
    await kadr(g.page, C[k], `${kat}/${k}-${s}.png`); console.log(x, ((Date.now() - t) / 1000).toFixed(0), 's');
  }
} finally { await g.stop(); }
