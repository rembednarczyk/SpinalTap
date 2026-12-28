// node flota.mjs <dist> <x> <z> [parametry]: czas klatki przy odjeździe i przybyciu zaparkowanego auta
import { gra } from './lib.mjs';
const [dist, X, Z, param = 'weather=clear&crowd=off&traffic=off'] = process.argv.slice(2);
const { page, stop } = await gra(dist, param, { w: 640, h: 360, godzina: 12 });
const w = await page.evaluate(async ({ x, z }) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame((t) => r(t)));
  s.teleport(x, z, 0); s.step(1);
  let od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl();
  const f = globalThis.__floty.parked, sc = globalThis.__scena, e = sc.getEngine();
  const gl = e._gl;
  // Czas samego rysowania sceny na procesorze: od początku render() do gl.finish().
  const render = () => { const t = performance.now(); f.update(f.kitSeen, { x, z }, 0.016, f.rear); const u = performance.now(); sc.render(); gl.finish(); return [u - t, performance.now() - t]; };
  const sr = (a, i) => { const v = a.map((q) => q[i]).sort((p, q) => p - q); return [v[v.length >> 1], v[v.length - 1]].map((q) => +q.toFixed(1)); };
  const wynik = {};
  const seria = (n, fn, ile = 8) => { const a = []; for (let i = 0; i < ile; i++) { fn(i); a.push(render()); render(); } wynik[n] = { 'update mediana,max': sr(a, 0), 'klatka mediana,max': sr(a, 1) }; };
  render(); render();
  seria('spokojna', () => {});
  const [id, m] = [...f.members].find(([, m]) => m.shown === 'far') ?? [...f.members][5];
  const v = m.view, t = m.transform;
  seria('odjazd+przybycie na przemian', (i) => (i % 2 ? f.spawn(id, v, t) : f.despawn(id)));
  if (!f.has(id)) f.spawn(id, v, t); render();
  globalThis.__reb = [];
  f.despawn(id); render(); f.spawn(id, v, t); render();
  wynik.przebudowy = globalThis.__reb.map(([n, k, ms]) => [n, k, +ms.toFixed(1)]);
  wynik.auta = f.stats; wynik.wierzcholki = (f.positions ?? f.buffers.positions).length / 3;
  return wynik;
}, { x: Number(X), z: Number(Z) });
console.log(JSON.stringify(w, null, 1));
await stop();
