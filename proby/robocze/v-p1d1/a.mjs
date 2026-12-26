import { gra, gotowe, klatka, KADRY, PO } from './h.mjs';
const g = await gra(PO, 'weather=rain&look=full', {});
const { page } = g;
try {
  // Kto jest w świecie.
  console.log(await page.evaluate(() => { const s = window.__seki; const p = s.state().player; const m = {}; for (const e of s.session.sim.world) { const k = (e.view?.kind ?? '-') + ':' + (e.faction ?? e.view?.look ?? e.view?.model ?? ''); (m[k] ??= []).push(e.position ? Math.hypot(e.position.x - p.x, e.position.z - p.z).toFixed(0) : '?'); } return JSON.stringify({ p, m: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.length + ' | ' + v.slice(0, 4)])) }, null, 1).slice(0, 5000); }));
  await klatka(page, 'out/a-tpp');
  console.log(await page.evaluate(() => Object.keys(window.__seki.session).join(',') + ' | ' + Object.keys(window.__seki.session.sim).join(',')));
} finally { await g.stop(); }
