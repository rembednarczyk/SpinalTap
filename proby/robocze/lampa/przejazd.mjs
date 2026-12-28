import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/v-lampa/lib.mjs';
const { page, stop } = await gra(process.argv[2], 'weather=clear&crowd=off&traffic=off', { w: 320, h: 180, godzina: 22 });
const wynik = await page.evaluate(async () => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const osiadz = async () => { const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl(); };
  const st = (v) => { const q = [...v].sort((a, b) => a - b); return { n: q.length, mediana: +q[q.length >> 1]?.toFixed(1), max: +q.at(-1)?.toFixed(1), suma: Math.round(q.reduce((a, b) => a + b, 0)) }; };
  await osiadz();
  const start = globalThis.__hb.map((h) => +h[0].toFixed(1));
  const h = globalThis.__halo, t = [];
  for (let i = 0; i < 15; i++) { const t0 = performance.now(); h.__b(...globalThis.__args); t.push(performance.now() - t0); }
  const siatka = [h.haloMesh.getTotalVertices(), h.haloMesh.getTotalIndices() / 3];
  globalThis.__fl = []; globalThis.__hb = [];
  const [a, b] = [[466, 232], [1010, 280]];
  for (let i = 0; i <= 20; i++) { const x = a[0] + (b[0] - a[0]) * i / 20, z = a[1] + (b[1] - a[1]) * i / 20; await s.tilesAt(x, z); s.teleport(x, z, 0); s.step(1); const od = s.frames(); while (s.frames() < od + 3) await kl(); }
  return { start, tesame: st(t), siatka, przejazdFlush: st(globalThis.__fl), przejazdPoswiaty: st(globalThis.__hb.map((q) => q[0])) };
});
console.log(JSON.stringify(wynik));
await stop();
