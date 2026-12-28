import { gra } from './lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, 'weather=clear&crowd=off&traffic=off', { w: 320, h: 180, godzina: 22 });
await page.evaluate(() => {
  globalThis.__os = async (n = 2) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const od = s.frames(); while (!(s.frames() > od + n && s.citySettled() && s.modelsLoading() === 0)) await kl(); };
  // Stan na ekranie, budowa z pamięci teraz i budowa z pustą pamięcią: te same pozycje?
  globalThis.__cmp = () => {
    const h = globalThis.__halo, poz = () => h.haloMesh ? Float32Array.from(h.haloMesh.getVerticesData('position')) : new Float32Array(0), idx = () => h.haloMesh ? h.haloMesh.getTotalIndices() : 0;
    const en = h.haloMesh?.isEnabled(false); const a = poz(), ia = idx(); h.__b(...globalThis.__args); const b = poz(), ib = idx(); const p = h.parts, stara = p.held; p.held = new WeakMap(); h.__b(...globalThis.__args); const c = poz(), ic = idx(); p.held = stara; h.haloMesh?.setEnabled(!!en);
    const r = (u, v, iu, iv) => { if (u.length !== v.length || iu !== iv) return { dl: [u.length / 3, v.length / 3, iu, iv] }; let n = 0, max = 0; const m = new Map(); for (let i = 0; i < u.length; i += 3) { const d = Math.abs(u[i + 1] - v[i + 1]); if (d > 1e-4) { n++; const k = u[i].toFixed(1) + ';' + u[i + 2].toFixed(1); m.set(k, Math.max(m.get(k) ?? 0, +d.toFixed(2))); max = Math.max(max, d); } } return { n, max: +max.toFixed(2), gdzie: [...m].slice(0, 8) }; };
    return { wierzch: a.length / 3, ekranPamiec: r(a, b, ia, ib), ekranSwieza: r(a, c, ia, ic) };
  };
});
await page.evaluate(() => __os()); console.log('START', JSON.stringify(await page.evaluate(() => __cmp())));
const wyb = (process.argv[4] ?? '').split(','); const trasy = { wodop: [[466, 232], [1010, 280]], powrot: [[1010, 280], [466, 232]], doMostu: [[600, 200], [900, 180]], most2: [[2250, 290], [2600, 330]], most2wstecz: [[2600, 330], [2250, 290]], zachod: [[0, 0], [-300, -230]], wiadukt: [[741, 100], [741, 200]], wiaduktN: [[760, 260], [741, 150]], bystrzS: [[2403, 420], [2403, 250]], bystrzN: [[2403, 150], [2403, 290]] };
for (const [n, [a, b]] of Object.entries(trasy).filter(([n]) => wyb.includes(n))) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.ceil(L / 25), w = []; let kr = 0;
  await page.evaluate(() => { globalThis.__hb = []; });
  for (let i = 0; i <= N; i++) { const q = await page.evaluate(async ([x, z]) => { const s = window.__seki, przed = globalThis.__hb.length; await s.tilesAt(x, z); s.teleport(x, z, 0); s.step(1); const od = s.frames(); while (s.frames() < od + 3) await new Promise((r) => requestAnimationFrame(r)); const t = globalThis.__hb.slice(przed); if (!t.length) return null; const c = __cmp(); return { t: t.map((h) => +h[0].toFixed(1)), c }; }, [a[0] + (b[0] - a[0]) * i / N, a[1] + (b[1] - a[1]) * i / N]); if (q) { w.push(...q.t); if (q.c.ekranSwieza.dl || q.c.ekranSwieza.n) { kr++; if (kr < 4) console.log('  roznica', n, i, JSON.stringify(q.c)); } } }
  await page.evaluate(() => __os()); w.sort((x, y) => x - y);
  console.log(n, 'budow', w.length, 'mediana', w[w.length >> 1], 'max', w.at(-1), 'kroki z roznica', kr, 'KONIEC', JSON.stringify(await page.evaluate(() => __cmp())));
}
await stop();
