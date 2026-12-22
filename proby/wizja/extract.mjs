// Jednorazowo: dane gry (tylko odczyt) -> src/kit/data.json. node extract.mjs [ścieżka repozytorium]
// Układ wyjścia: metry, x na wschód, Z three = −z gry (północ = −Z), y w górę.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const REPO = process.argv[2] ?? '/home/user/SpinalTap';
const MAPA = join(REPO, 'packages/app/public/map');
const [X0, X1, Z0, Z1] = [60, 700, -330, 160]; // układ gry
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const chunks = [], props = {};
let atrybucja = '';
for (const f of readdirSync(MAPA)) {
  if (f.endsWith('.chunks.json')) { const d = JSON.parse(readFileSync(join(MAPA, f))); atrybucja ||= d.attribution; chunks.push(...d.chunks); }
  if (f.endsWith('.props.json')) Object.assign(props, JSON.parse(readFileSync(join(MAPA, f))).props);
}
const widziane = new Set(), budynki = [];
for (const c of chunks) for (const b of c.buildings) {
  if (widziane.has(b.id) || b.x < X0 || b.x > X1 || b.z < Z0 || b.z > Z1) continue;
  widziane.add(b.id);
  // obrys w grze jest CCW w (x, z); po odbiciu normalna krawędzi (dx, dZ) na zewnątrz to (dZ, −dx) z minusem, liczy ją plac.js
  const flat = (o) => { const p = []; for (let i = 0; i < o.length; i += 2) p.push([r1(b.x + o[i]), r1(-(b.z + o[i + 1]))]); return p; };
  budynki.push({
    id: b.id, ...(b.name ? { nazwa: b.name } : {}), obrys: flat(b.outline), ...(b.parts.length > 1 ? { czesci: b.parts.map(flat) } : {}),
    y: b.y, h: b.height, ...(b.roof ? { dach: b.roof } : {}), ...(b.roofShape ? { ksztalt: b.roofShape } : {}),
    p: b.levels, uz: b.use, ...(b.heritage ? { zabytek: 1 } : {}), ...(b.shopfront ? { witryny: 1 } : {}),
  });
}
// teren: wspólna siatka 5 m z siatek kafli (wiersze po z, kolumny po x), poza zasięgiem najbliższa wartość
const siatki = chunks.map((c) => c.terrain);
const probka = (x, z) => {
  let naj = null, dn = Infinity;
  for (const t of siatki) {
    const mx = t.originX + (t.cols - 1) * t.cell, mz = t.originZ + (t.rows - 1) * t.cell;
    const cx = Math.min(mx, Math.max(t.originX, x)), cz = Math.min(mz, Math.max(t.originZ, z)), d = Math.hypot(cx - x, cz - z);
    if (d < dn) { dn = d; naj = [t, cx, cz]; if (d === 0) break; }
  }
  const [t, cx, cz] = naj, fx = (cx - t.originX) / t.cell, fz = (cz - t.originZ) / t.cell;
  const i = Math.min(t.cols - 2, Math.floor(fx)), j = Math.min(t.rows - 2, Math.floor(fz)), a = fx - i, b = fz - j, H = (p, q) => t.heights[q * t.cols + p];
  return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b;
};
const teren = { x0: X0, z0: -Z1, krok: 5, kol: (X1 - X0) / 5 + 1, wier: (Z1 - Z0) / 5 + 1, y: [] };
for (let j = 0; j < teren.wier; j++) for (let i = 0; i < teren.kol; i++) teren.y.push(r1(probka(X0 + i * 5, -(teren.z0 + j * 5))));
// meble: [x, y, Z, obrót]; obrót gry (y, układ lewoskrętny) po odbiciu zmienia znak
const chce = { bench: 'lawki', 'lamp-pastoral': 'latarnie', planter: 'donice', manhole: 'wlazy', tree: 'drzewa', bollard: 'slupki', 'cafe-garden': 'ogrodki', 'lamp-road': 'latarnieDrogowe' };
const meble = Object.fromEntries(Object.values(chce).map((k) => [k, []]));
for (const p of Object.values(props)) for (const [k, n] of Object.entries(chce)) {
  const v = p[k] ?? [];
  for (let i = 0; i < v.length; i += 5) {
    const [x, y, z, r] = v.slice(i, i + 4);
    const daleko = k === 'tree' ? x < X0 || x > X1 || z < Z0 || z > Z1 : x < 200 || x > 500 || z < -150 || z > -30;
    if (!daleko) meble[n].push([r1(x), r2(y), r1(-z), r2(-r)]);
  }
}
const ulice = [];
for (const c of chunks) for (const s of c.streets) {
  const l = []; for (let i = 0; i < s.line.length; i += 2) l.push([s.line[i], -s.line[i + 1]]);
  if (l.some(([x, Z]) => x > X0 && x < X1 && -Z > Z0 && -Z < Z1)) ulice.push({ n: s.name, sz: r1((s.half?.[0] ?? 3) * 2), l });
}
const out = JSON.stringify({ atrybucja, budynki, teren, meble, ulice });
writeFileSync(new URL('./src/kit/data.json', import.meta.url), out);
console.log(`${budynki.length} budynków, teren ${teren.kol}×${teren.wier}, ${ulice.length} ulic, ${(out.length / 1024).toFixed(0)} KB`, Object.fromEntries(Object.entries(meble).map(([k, v]) => [k, v.length])), atrybucja);
