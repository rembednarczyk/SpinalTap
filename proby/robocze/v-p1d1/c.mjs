import { gra, gotowe, klatka, zrodla, PO } from './h.mjs';
import { writeFileSync } from 'node:fs';
const { page, stop } = await gra(PO, 'weather=rain&look=full', { fpp: true });
try {
  await page.evaluate(() => { const s = window.__seki; const { inventory: inv, equipment, ammo } = s.session.saves.snapshot().domain; const pistol = { uid: `i${inv.nextUid}`, def: 'unity9', rarity: 'common', level: 1, loaded: 12, mods: {} }; s.jump({ inventory: { ...inv, items: [...inv.items, pistol], nextUid: inv.nextUid + 1 }, equipment: { ...equipment, secondary: pistol.uid, active: 'secondary' }, ammo: { ...ammo, '9mm': 48 } }); s.teleport(321.5, -76, Math.PI); s.step(20, {}); });
  await klatka(page, 'out/c-fpp');
  // Przeciwnik z 4 m.
  const en = await page.evaluate(() => { const s = window.__seki; const e = [...s.session.sim.world].filter((e) => e.view?.kind === 'enemy'); return e.map((e) => ({ p: e.position, yaw: e.yaw, w: e.weapon ?? e.view })); });
  console.log(JSON.stringify(en).slice(0, 600));
  const p = en[0].p;
  await page.evaluate((p) => { const s = window.__seki; s.step(1, { toggleCamera: true }); s.teleport(p.x + 9, p.z + 9, -2.35); s.step(1); s.view({ x: p.x + 2.4, y: p.y + 1.5, z: p.z + 2.4 }, { x: p.x, y: p.y + 1, z: p.z }); }, p);
  await klatka(page, 'out/c-wrog');
  // Zaparkowany sedan i kierowca.
  const seat = await page.evaluate(() => { const s = window.__seki; s.view(null); const c = [...s.session.sim.world].filter((e) => e.parkedCar); const pl = s.state().player; const n = c.map((e) => ({ x: e.position.x, z: e.position.z, m: e.parkedCar.model, d: Math.hypot(e.position.x - pl.x, e.position.z - pl.z) })).sort((a, b) => a.d - b.d); return n.slice(0, 5); });
  console.log(JSON.stringify(seat));
  const z = await zrodla(page); const ol = [...z.values()].filter((t) => /uniform vec4 color;/.test(t) && !/noise|vec3 fogColor/.test(t));
  writeFileSync('out/outline.txt', ol.join('\n=======\n')); console.log('programów z color', ol.length, 'ze znakiem', ol.filter((t) => t.includes('0.99216')).length);
} finally { await stop(); }
