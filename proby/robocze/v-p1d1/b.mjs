import { gra, gotowe, klatka, PO } from './h.mjs';
const { page, stop } = await gra(PO, 'weather=rain&look=full', {});
const st = (n, i = {}) => page.evaluate(([n, i]) => window.__seki.step(n, i), [n, i]);
/** Klatka od razu po kroku, bez czekania na następne. */
const zaraz = async (plik, n, i) => { await page.evaluate(([n, i]) => { const G = globalThis.__g; G.out = []; G.want = 1; window.__seki.step(n, i); }, [n, i]); await page.waitForFunction(() => globalThis.__g.out.length > 0, null, { timeout: 60000 }); await zapisz(plik); };
import { writeFileSync } from 'node:fs';
const zapisz = async (plik) => { const r = await page.evaluate(() => { const b64 = (u) => { let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); }; const o = globalThis.__g.out[0]; return { w: o.w, h: o.h, inn: b64(o.inn), out: b64(o.out), z: [...o.z] }; }); writeFileSync(plik + '.in.rgba', Buffer.from(r.inn, 'base64')); writeFileSync(plik + '.out.rgba', Buffer.from(r.out, 'base64')); writeFileSync(plik + '.json', JSON.stringify({ w: r.w, h: r.h, z: r.z })); console.log(plik, r.z); };
try {
  await page.evaluate(() => { const s = window.__seki; const { inventory: inv, equipment, ammo } = s.session.saves.snapshot().domain; const pistol = { uid: `i${inv.nextUid}`, def: 'unity9', rarity: 'common', level: 1, loaded: 12, mods: {} }; s.jump({ inventory: { ...inv, items: [...inv.items, pistol], nextUid: inv.nextUid + 1 }, equipment: { ...equipment, secondary: pistol.uid, active: 'secondary' }, ammo: { ...ammo, '9mm': 48 } }); s.teleport(321.5, -76, Math.PI); s.step(20, { aim: true }); });
  await gotowe(page);
  await klatka(page, 'out/b-ulica');
  for (let k = 0; k < 3; k++) { await st(1, { aim: true, fire: true }); await st(10, { aim: true }); }
  await zaraz('out/b-strzal', 2, { aim: true });
  await st(30, { scan: true }); await gotowe(page); await page.evaluate(() => { const s = window.__seki; for (let i = 0; i < 1; i++) s.step(5, { scan: true }); });
  await klatka(page, 'out/b-skaner');
  await st(20, {});
  const seat = await page.evaluate(() => { const s = window.__seki; s.teleport(300, -110, 0); s.step(1); return s.seatInNearestCar(); });
  console.log('auto', seat, JSON.stringify(await page.evaluate(() => window.__seki.state().player)));
  await st(5, {});
  await klatka(page, 'out/b-auto');
} finally { await stop(); }
