// s.mjs <po|przed> <A|B|C>
import { gra, ustaw, start, gotowe, klatka, KADRY, PO, PRZED } from './h.mjs';
const [w, z] = process.argv.slice(2), po = w === 'po', K = { raw: po };
const { page, stop } = await gra(po ? PO : PRZED, 'weather=rain&look=full', {});
const uzbroj = () => page.evaluate(() => { const s = window.__seki; const { inventory: inv, equipment, ammo } = s.session.saves.snapshot().domain; const p = { uid: `i${inv.nextUid}`, def: 'unity9', rarity: 'common', level: 1, loaded: 12, mods: {} }; s.jump({ inventory: { ...inv, items: [...inv.items, p], nextUid: inv.nextUid + 1 }, equipment: { ...equipment, secondary: p.uid, active: 'secondary' }, ammo: { ...ammo, '9mm': 48 } }); });
const oko = async (q, o, c, fov) => page.evaluate(async ({ q, o, c, fov }) => { const s = window.__seki; if (q) { await s.tilesAt(q[0], q[1]); s.teleport(q[0], q[1], q[2] ?? 0); s.step(2); } const y = s.session.sim.player().position.y; globalThis.__kadr = fov ? { fov: fov * Math.PI / 180, przes: 0 } : null; s.view({ x: o[0], y: y + o[1], z: o[2] }, { x: c[0], y: y + c[1], z: c[2] }); }, { q, o, c, fov });
const RENDER = `void (() => { const seen = new Set(); const q = [window.__seki.session]; while (q.length) { const o = q.shift(); if (!o || typeof o !== 'object' || seen.has(o) || seen.size > 6000) continue; seen.add(o); if (o.rig && o.fx && o.materials && o.stage) return (globalThis.__r = o); for (const k of Object.keys(o)) { try { q.push(o[k]); } catch {} } } })()`;
const lawka = () => oko([325, -92, 0], [345.5, 1.3, -90.5], [352, 0.9, -84.5], 50);
const stan = async (q) => {
  await page.evaluate(() => { const s = window.__seki; s.view(null); s.teleport(300, -84, Math.PI / 2); s.step(40, { moveZ: 1 }); }); await gotowe(page); await page.evaluate(RENDER);
  const t = await page.evaluate(async () => {
    const s = window.__seki, G = globalThis.__g, r = globalThis.__r, kl = () => new Promise((f) => requestAnimationFrame(() => f())), n = async (k) => { const od = s.frames(); while (s.frames() < od + k) await kl(); };
    await n(2); G.draws = 0; let f0 = s.frames(); await n(3); const draws = G.draws / (s.frames() - f0), kl_ = [];
    for (let i = 0; i < 6; i++) { const t0 = performance.now(), a = s.frames(); await n(1); kl_.push(Math.round((performance.now() - t0) / (s.frames() - a))); }
    G.time = true; G.times = []; await n(5); G.time = false;
    const T = r ? r.stage.engine.getLoadedTexturesCache() : [];
    return { draws, klatki: kl_, farba: G.times.map(Math.round), pp: r?.rig.camera._postProcesses.filter(Boolean).map((p) => p.name + ':' + p.samples), ekran: T.filter((t) => t.width === 1280 && t.height === 720).length, tekstur: T.length, q: r?.stage.options.quality };
  }); console.log('KOSZT', w, q, JSON.stringify(t));
};
try {
  if (z === 'A') {
    await uzbroj();
    await page.evaluate(() => { const s = window.__seki, x = 312, zz = -83; s.teleport(x, zz - 0.8, 0); s.step(30, { aim: true }); const y = s.state().player.y; s.view({ x: x + 0.3, y: y + 1.6, z: zz + 3.2 }, { x, y: y + 1, z: zz - 0.8 }); });
    await gotowe(page); await page.waitForTimeout(9000); await page.evaluate(() => window.__seki.step(2, { aim: true, fire: true }));
    await klatka(page, `out/${w}-para`, K);
    await lawka(); await klatka(page, `out/${w}-lawka`, K);
    await oko([545, -40], [533.5, 1.5, -47], [537, 0.9, -41], 55); await klatka(page, `out/${w}-stolik`, K);
    await page.evaluate(async () => { const s = window.__seki; s.view(null); globalThis.__kadr = null; await s.tilesAt(321.5, -76); s.teleport(321.5, -76, Math.PI); s.step(1, { toggleCamera: true }); s.step(20, {}); });
    await klatka(page, `out/${w}-fpp`, K);
    if (po) { // skaner bez zapisu klatki: sama siła farby
      const v = await page.evaluate(async () => { const s = window.__seki, G = globalThis.__g; const w = []; for (let i = 0; i < 3; i++) { s.step(i ? 10 : 2, { scan: true }); G.out = []; G.want = 1; const kl = () => new Promise((r) => requestAnimationFrame(() => r())); while (!G.out.length) await kl(); const o = G.out[0]; let d = 0; for (let k = 0; k < o.inn.length; k += 4) if (o.inn[k] !== o.out[k] || o.inn[k + 1] !== o.out[k + 1] || o.inn[k + 2] !== o.out[k + 2]) d++; w.push([o.z[2], d]); } return w; }); console.log('SKANER', JSON.stringify(v));
    }
  }
  if (z === 'B') {
    await page.evaluate(() => { const s = window.__seki; s.teleport(300, -84, Math.PI / 2); s.step(40, { moveZ: 1 }); }); await gotowe(page);
    for (let k = 0; k < 3; k++) { if (k) await page.evaluate(() => window.__seki.step(1, { moveZ: 1 })); await klatka(page, `out/${w}-r${k}`, K); }
    for (let k = 3; k < 5; k++) { await page.evaluate(() => window.__seki.step(1, { lookYaw: 0.01 })); await klatka(page, `out/${w}-r${k}`, K); }
  }
  if (z === 'C') {
    await stan('high');
    if (po) console.log('PRZELACZNIKI', JSON.stringify(await page.evaluate(async () => {
      const s = window.__seki, r = globalThis.__r, kl = () => new Promise((f) => requestAnimationFrame(() => f())), n = async (k) => { const od = s.frames(); while (s.frames() < od + k) await kl(); };
      const pp = () => r.rig.camera._postProcesses.filter(Boolean).map((p) => p.name + ':' + p.samples).join(' '), w = {}, L = r.fx.limiter;
      w.przed = L.recent; for (let i = 0; i < 8; i++) r.playEffect({ kind: 'memory-glitch' }); w.po8 = L.recent; w.kolejny = L.tryFlash(); w.pp0 = pp();
      r.setGraphicsOptions({ effects: { contactShade: false, bloom: false } }); await n(2); w.bez = pp(); r.setGraphicsOptions({ effects: { contactShade: true, bloom: true } }); await n(2); w.z = pp();
      w.metody = Object.getOwnPropertyNames(Object.getPrototypeOf(r)).filter((k) => /flash|reduc|graph/i.test(k)); return w; })));
    if (po) { const v = await page.evaluate(async () => { const s = window.__seki, G = globalThis.__g, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const w = []; for (let i = 0; i < 8; i++) { s.step(15, { scan: true }); G.out = []; G.want = 1; while (!G.out.length) await kl(); const o = G.out[0]; let d = 0; for (let k = 0; k < o.inn.length; k += 4) if (o.inn[k] !== o.out[k] || o.inn[k + 1] !== o.out[k + 1] || o.inn[k + 2] !== o.out[k + 2]) d++; w.push([+o.z[2].toFixed(3), d]); } return w; }); console.log('SKANER', JSON.stringify(v)); }
    if (po) { const v = await page.evaluate(async () => { const s = window.__seki, G = globalThis.__g, kl = () => new Promise((r) => requestAnimationFrame(() => r())); s.view(null); s.step(60, {}); const { inventory: inv, equipment, ammo } = s.session.saves.snapshot().domain; const p = { uid: `i${inv.nextUid}`, def: 'unity9', rarity: 'common', level: 1, loaded: 12, mods: {} }; s.jump({ inventory: { ...inv, items: [...inv.items, p], nextUid: inv.nextUid + 1 }, equipment: { ...equipment, secondary: p.uid, active: 'secondary' }, ammo: { ...ammo, '9mm': 48 } }); s.step(1, { toggleCamera: true }); s.step(30, {}); const od = s.frames(); while (!(s.frames() > od + 2 && s.modelsLoading() === 0)) await kl(); G.out = []; G.want = 1; while (!G.out.length) await kl(); const o = G.out[0], r = {}; for (let y = 0; y < o.h / 2; y++) for (let x = o.w / 3; x < o.w; x++) { const k = 4 * (y * o.w + Math.floor(x)), a = o.inn[k + 3], q = a === 253 ? 'czyste253' : a >= 220 && a <= 226 ? 'postac' : null; if (!q) continue; r[q] ??= [0, 0]; r[q][0]++; if (o.inn[k] !== o.out[k] || o.inn[k + 1] !== o.out[k + 1] || o.inn[k + 2] !== o.out[k + 2]) r[q][1]++; } const st = s.state().cameraMode; s.step(1, { toggleCamera: true }); return { st, r }; }); console.log('FPP', JSON.stringify(v)); }
    await ustaw(page, 'medium'); await start(page, 22); await stan('medium');
    const c = await page.evaluate(() => { const s = window.__seki, x = 300, z = -110; const c = s.cars().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (!c) return null; s.teleport(c.x + 12, c.z + 12, 0); const d = s.cars().sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; const f = [Math.sin(d.yaw), Math.cos(d.yaw)], sx = Math.cos(d.yaw), sz = -Math.sin(d.yaw); s.view({ x: d.x + f[0] * 2.9 - sx * 1.2, y: d.y + 1.5, z: d.z + f[1] * 2.9 - sz * 1.2 }, { x: d.x, y: d.y + 1.0, z: d.z }); return d; }); console.log(JSON.stringify(c));
    if (c) await klatka(page, `out/${w}-auto`, K);
    await ustaw(page, 'low'); await start(page, 22); await stan('low');
    await lawka(); await klatka(page, `out/${w}-low`, K);
  }
} finally { await stop(); }
