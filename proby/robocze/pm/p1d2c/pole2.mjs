import { gra } from '../lib.mjs';
const g = await gra(process.argv[2], 'weather=rain&look=full,postacie&crowd=off&traffic=off' + (process.argv[3] ?? ''), { godzina: 22, w: 320, h: 180 });
try {
  console.log(await g.page.evaluate(async () => {
    const s = window.__seki, seen = new Set(); let mat = null;
    const find = (o, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 5 || mat) return; seen.add(o); if (o.neon && o.neon.field) { mat = o; return; } for (const k of Object.getOwnPropertyNames(o)) { try { find(o[k], d + 1); } catch {} } };
    find(s.session, 0); if (!mat) return 'brak';
    const out = [], kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.teleport(317, -84, 0); s.step(1); s.view({ x: 317, y: 1, z: -84 }, { x: 317, y: 1, z: -90 });
    const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled())) await kl();
    const F = mat.neon.field;
    for (const [n, x, z] of [['koi', 315, -92], ['koi1m', 315, -91], ['koi2m', 315, -90], ['koi3m', 315, -89], ['koi5m', 315, -87], ['klin', 319.4, -74.6], ['ramen', 314, -74.8], ['srodek', 317, -84], ['wsch', 330, -88], ['daleko', 345, -90], ['krag', 390, -95], ['zach', 285, -84]])
      for (const h of [1.9]) out.push(n + ' h' + h + ' ' + [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].map(([a, b]) => (F.lightAt(x + a, -0.5 + h, z + b) ?? []).map((v) => v.toFixed(2)).join(',')).join(' | '));
    return out.join('\n');
  }));
} finally { await g.stop(); }
