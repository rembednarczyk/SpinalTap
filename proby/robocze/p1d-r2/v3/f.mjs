// Koszt i łańcuch przebiegów: f.mjs <parametr look> <jakości> [klatki 0/1] [przełączniki 0/1]
import { gra, ustaw, start, gotowe, klatka, PO, PRZED } from './h.mjs';
const [look, qs, kl, prz, dist] = process.argv.slice(2);
const first = qs.split(',')[0];
const { page, stop } = await gra(dist === 'main' ? PRZED : PO, 'weather=rain' + (look === '-' ? '' : '&look=' + look), { quality: 'high', ...(first !== 'high' ? { quality: first } : {}) });
const RENDER = () => { const seen = new Set(); const q = [window.__seki.session]; while (q.length) { const o = q.shift(); if (!o || typeof o !== 'object' || seen.has(o) || seen.size > 4000) continue; seen.add(o); if (o.rig && o.fx && o.materials && o.stage) return (globalThis.__r = o); for (const k of Object.keys(o)) { try { q.push(o[k]); } catch {} } } return null; };
const stan = async (q) => {
  await page.evaluate(() => { const s = window.__seki; s.teleport(300, -84, Math.PI / 2); s.step(40, { moveZ: 1 }); }); await gotowe(page);
  await page.evaluate(`void (${RENDER})()`);
  const t = await page.evaluate(async () => {
    const s = window.__seki, G = globalThis.__g, r = globalThis.__r, kl = () => new Promise((f) => requestAnimationFrame(() => f()));
    const n = async (k) => { const od = s.frames(); while (s.frames() < od + k) await kl(); };
    await n(2); G.draws = 0; G.fs = 0; let f0 = s.frames(); await n(4); const f1 = s.frames(); const draws = G.draws / (f1 - f0), fs = G.fs / (f1 - f0);
    const t0 = performance.now(), a = s.frames(); await n(5); const klatka = (performance.now() - t0) / (s.frames() - a);
    G.time = true; G.times = []; await n(6); G.time = false;
    const gl = r?.stage.engine._gl, pp = r?.rig.camera._postProcesses.filter(Boolean).map((p) => p.name + ':' + p.samples);
    const rtt = r ? r.stage.engine.getLoadedTexturesCache().filter((t) => t.width === 1280 && t.height === 720).map((t) => `${t.type}/${t.format}/${t.samples}`) : [];
    return { draws, fs, klatka: Math.round(klatka), farba: G.times.map((x) => Math.round(x)), pp, rttEkranu: rtt.length, rtt, q: s.session && r?.stage.options.quality };
  });
  console.log(JSON.stringify({ look, q, ...t }));
  if (kl === '1') await klatka(page, `out/f-${q}`);
};
try {
  await stan(first);
  if (prz === '1') {
    const x = await page.evaluate(async () => {
      const s = window.__seki, r = globalThis.__r, kl = () => new Promise((f) => requestAnimationFrame(() => f())); const n = async (k) => { const od = s.frames(); while (s.frames() < od + k) await kl(); };
      const pp = () => r.rig.camera._postProcesses.filter(Boolean).map((p) => p.name + ':' + p.samples).join(' '); const w = {};
      const L = r.fx.limiter; w.limitPrzed = L.recent; for (let i = 0; i < 8; i++) r.playEffect({ kind: 'memory-glitch' }); w.limitPo8 = L.recent; w.kolejny = L.tryFlash();
      const set = r.setGraphicsOptions ?? null; w.jest = !!set; if (set) { set.call(r, { effects: { contactShade: false, bloom: false } }); await n(2); w.bez = pp(); set.call(r, { effects: { contactShade: true, bloom: true } }); await n(2); w.z = pp(); }
      w.metody = Object.getOwnPropertyNames(Object.getPrototypeOf(r)).filter((k) => /flash|effect|graph/i.test(k));
      return w;
    }); console.log(JSON.stringify(x));
  }
  for (const q of qs.split(',').slice(1)) {
    // Zmiana jakości z opcji gry, z przeładowaniem strony, jak u gracza.
    await ustaw(page, q); await start(page, 22); await stan(q);
  }
} finally { await stop(); }
