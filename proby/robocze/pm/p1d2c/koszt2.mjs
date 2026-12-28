import { gra } from '../lib.mjs';
const g = await gra(process.argv[2], 'weather=rain&look=full,postacie&crowd=off&traffic=off', { godzina: 22, w: 320, h: 180 });
try {
  console.log(await g.page.evaluate(async () => {
    const s = window.__seki, seen = new Set(); let mat = null;
    const find = (o, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 5 || mat) return; seen.add(o); if (o.neon && o.neon.field) { mat = o; return; } for (const k of Object.getOwnPropertyNames(o)) { try { find(o[k], d + 1); } catch {} } };
    find(s.session, 0); if (!mat) return 'brak';
    const out = [], kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.teleport(317, -84, 0); s.step(1); s.view({ x: 317, y: 1, z: -84 }, { x: 317, y: 1, z: -90 });
    const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled())) await kl();
    const N = mat.neon.figures, F = mat.neon.field; out.length = 0;
    for (const [n, x, z] of [['koi', 315, -92], ['klin', 319.4, -74.6], ['srodek', 317, -84]]) { let t = performance.now(); for (let i = 0; i < 3000; i++) F.signAt(x + i * 1e-4, 1, z); const a = (performance.now() - t) / 3000; const o = {}; t = performance.now(); for (let i = 0; i < 3000; i++) N.follow(o, { x: x + i * 1e-4, y: -0.5, z }, 0.016); out.push(n + ' barwa ' + a.toFixed(4) + ' ms, cały odczyt ' + ((performance.now() - t) / 3000).toFixed(4) + ' ms na postać'); }
    return out.join('\n');
  }));
} finally { await g.stop(); }
