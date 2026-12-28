import { gra } from '../lib.mjs';
const g = await gra(process.argv[2], 'weather=rain&look=full,postacie', { godzina: 22, w: 320, h: 180 });
try {
  console.log(await g.page.evaluate(async () => {
    const s = window.__seki, seen = new Set(); let mat = null;
    const find = (o, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 5 || mat) return; seen.add(o); if (o.neon && o.neon.field) { mat = o; return; } for (const k of Object.getOwnPropertyNames(o)) { try { find(o[k], d + 1); } catch {} } };
    find(s.session, 0); if (!mat) return 'brak';
    const out = [], kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    const N = mat.neon.figures, F = mat.neon.field, C = N.crowd;
    for (const [n, x, z] of [['klinika', 317, -84], ['deptak', 345, -90]]) {
      s.teleport(x, z, 0); s.step(1); s.view({ x: x - 4, y: 1.5, z: z - 4 }, { x: x + 10, y: 1, z });
      let od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      // Kto jest pytany w jednej klatce i ile siatek dostaje swoje światło.
      let kto = [], tlum = 0, wiaz = 0; const [f, a, b] = [N.follow, C.add, N.bind];
      N.follow = function (w, p, dt) { kto.push([w, { x: p.x, y: p.y, z: p.z }]); return f.call(N, w, p, dt); };
      C.add = function (...v) { tlum++; return a.apply(C, v); }; N.bind = function (...v) { wiaz++; return b.apply(N, v); };
      s.step(1); od = s.frames(); while (!(s.frames() > od)) await kl();
      delete N.follow; delete C.add; delete N.bind;
      const kl0 = kto.length;
      const med = (k) => { const w = []; for (let i = 0; i < 9; i++) w.push(k()); w.sort((p, q) => p - q); return w[4]; };
      const pieszy = kto.map(([, p]) => p), kto2 = pieszy.map(() => ({}));
      const mierz = (lista, klatek, v) => med(() => { const ids = lista.map(() => ({})), ps = lista.map((p) => ({ ...p })); ids.forEach((o, i) => N.follow(o, ps[i], 1 / 60)); const t = performance.now(); for (let k = 0; k < klatek; k++) for (let i = 0; i < ids.length; i++) { ps[i].x += v / 60 * (k % 240 < 120 ? 1 : -1); N.follow(ids[i], ps[i], 1 / 60); } return (performance.now() - t) / klatek; });
      out.push(`${n}: w klatce pytanych ${kl0}, z tego tłum ${tlum}, siatek ze światłem ${wiaz}`);
      if (kl0) out.push(`  zwykły tłum w marszu ${mierz(pieszy, 400, 1.4).toFixed(4)} ms na klatkę, stojąc ${mierz(pieszy, 400, 0).toFixed(4)} ms`);
      const dwunastu = Array.from({ length: 12 }, (_, i) => ({ x: x + (i % 4) * 1.5 - 2, y: -0.5, z: z + Math.floor(i / 4) * 1.5 }));
      out.push(`  12 osób w marszu ${mierz(dwunastu, 600, 1.4).toFixed(4)} ms na klatkę, w biegu 5 m/s ${mierz(dwunastu, 600, 5).toFixed(4)} ms, stojąc ${mierz(dwunastu, 600, 0).toFixed(4)} ms`);
      out.push(`  sama barwa ${med(() => { const t = performance.now(); for (let i = 0; i < 1500; i++) F.signAt(x + i * 1e-3, 1, z); return (performance.now() - t) / 1500; }).toFixed(4)} ms na pytanie`);
      const o = {}, w = { parent: { parent: o } }, e = { setFloat2() {}, setFloat3() {}, setFloat4() {} }; N.follow(o, { x, y: 0, z }, 1 / 60);
      out.push(`  oddanie światła siatce ${(med(() => { const t = performance.now(); for (let i = 0; i < 20000; i++) N.bind(e, w); return (performance.now() - t) / 20000; }) * 1000).toFixed(3)} µs`);
      const l = N.follow(o, { x, y: 0, z }, 1 / 60);
      out.push(`  tłum 46: lista najbliższych ${med(() => { const t = performance.now(); for (let k = 0; k < 500; k++) { C.begin(); for (let i = 0; i < 46; i++) C.add((i * 37) % 46, { x: i, y: 0, z: i }, { ...l, s: 1 }); C.end(); } return (performance.now() - t) / 500; }).toFixed(4)} ms`);
    }
    return out.join('\n');
  }));
} finally { await g.stop(); }
