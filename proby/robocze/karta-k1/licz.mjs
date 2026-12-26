import { readFileSync, existsSync } from 'node:fs';
const f32 = (f) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, u32 = (f) => { const b = readFileSync(f); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const k = (x) => (x / 1000).toFixed(0).padStart(6);
const rodzaj = (r) => { const n = r.name ?? '', m = r.mat ?? '';
  if (/^props/.test(n)) return 'meble'; if (/^map-(near|far)/.test(n)) return 'sciany'; if (/^map-(ground|terrain)/.test(n)) return 'grunt'; if (/^map-skyline/.test(n)) return 'skyline';
  if (/^(parked|vehicle)/.test(n)) return 'auta'; if (/^drone/.test(n)) return 'drony'; if (/^crowd/.test(n) || /imported/.test(m)) return 'postacie'; return 'reszta'; };
const PROG = +(process.env.PROG ?? 74.9), PAD = +(process.env.PAD ?? 0);
for (const n of process.argv.slice(2)) {
  const s = JSON.parse(readFileSync(`z1/${n}.json`)), V = s.view, [ex, ey, ez] = s.eye, P = s.planes, cache = new Map();
  const zOf = (x, y, z) => x * V[2] + y * V[6] + z * V[10] + V[14];
  // rogi bryły widzenia (cullByBox): przez odwrócenie rzutu
  const pr = s.proj, tx = 1 / pr[0], ty = 1 / pr[5], R = [], near = 0.1;
  for (const d of [near, s.maxZ]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const vx = a * tx * d - V[12], vy = b * ty * d - V[13], vz = d - V[14]; R.push([vx * V[0] + vy * V[1] + vz * V[2], vx * V[4] + vy * V[5] + vz * V[6], vx * V[8] + vy * V[9] + vz * V[10]]); }
  const boxIn = (b) => { for (const p of P) { let any = false; for (let c = 0; c < 8 && !any; c++) if ((c & 1 ? b[3] : b[0]) * p[0] + (c & 2 ? b[4] : b[1]) * p[1] + (c & 4 ? b[5] : b[2]) * p[2] + p[3] >= 0) any = true; if (!any) return false; }
    for (let a = 0; a < 3; a++) if (R.every((q) => q[a] < b[a]) || R.every((q) => q[a] > b[a + 3])) return false; return true; };
  const boxZ = (b) => { let m = 1e9; for (let c = 0; c < 8; c++) m = Math.min(m, zOf(c & 1 ? b[3] : b[0], c & 2 ? b[4] : b[1], c & 4 ? b[5] : b[2])); return m; };
  const geo = (id) => { if (cache.has(id)) return cache.get(id); const m = s.meta[id]; let o; const bins = [0, 0, 0]; const f = `z1/${n}-${id}-p.bin`;
    if (!existsSync(f)) { const d = Math.hypot(m.c[0] - ex, m.c[1] - ey, m.c[2] - ez); bins[d < 25 ? 0 : d < 75 ? 1 : 2] = 1; o = { bins, srodek: true }; }
    else { const p0 = f32(f), I = u32(`z1/${n}-${id}-i.bin`), W = m.world, p = new Float32Array(p0.length); for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p0[i], p0[i + 1], p0[i + 2]]; for (let c = 0; c < 3; c++) p[i + c] = x * W[c] + y * W[4 + c] + z * W[8 + c] + W[12 + c]; }
      const nT = I.length / 3; let kadr = 0, daleko = 0, kd = 0; const T = { 256: new Map(), 64: new Map(), 32: new Map() }, want = /^(props-|parked)/.test(m.name) && !/halo|far/.test(m.name);
      for (let t = 0; t < nT; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, x = (p[a] + p[b] + p[c]) / 3, y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
        const d = Math.hypot(x - ex, y - ey, z - ez); bins[d < 25 ? 0 : d < 75 ? 1 : 2]++;
        let out = false; for (const q of P) if (q[0] * p[a] + q[1] * p[a + 1] + q[2] * p[a + 2] + q[3] < 0 && q[0] * p[b] + q[1] * p[b + 1] + q[2] * p[b + 2] + q[3] < 0 && q[0] * p[c] + q[1] * p[c + 1] + q[2] * p[c + 2] + q[3] < 0) { out = true; break; }
        const zz = Math.min(zOf(p[a], p[a + 1], p[a + 2]), zOf(p[b], p[b + 1], p[b + 2]), zOf(p[c], p[c + 1], p[c + 2])); if (!out) { kadr++; if (zz > PROG) kd++; } if (zz > PROG) daleko++;
        if (want) for (const S of [64, 32]) { const key = Math.floor(x / S) + ':' + Math.floor(z / S); let g = T[S].get(key); if (!g) T[S].set(key, (g = { t: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] })); g.t++; for (const v of [a, b, c]) for (let q = 0; q < 3; q++) { if (p[v + q] < g.b[q]) g.b[q] = p[v + q]; if (p[v + q] > g.b[q + 3]) g.b[q + 3] = p[v + q]; } } }
      for (let i = 0; i < 3; i++) bins[i] /= nT; o = { bins, nT, kadr, daleko, kd, T, want }; }
    cache.set(id, o); return o; };
  const pas = (r) => r.cele >= 2 ? 'BUFOR' : r.w === s.w && r.h === s.h ? 'OBRAZ' : r.w === r.h ? 'CIEN' : r.name ? 'POSWIATA' : 'EFEKTY';
  const A = {}; for (const r of s.rows) { const q = pas(r), kd = r.outline ? 'obrysy' : rodzaj(r), o = ((A[q] ??= {})[kd] ??= { w: 0, t: 0, b: [0, 0, 0] }); o.w++; o.t += r.tri; const g = r.id >= 0 ? geo(r.id).bins : [0, 0, 0]; for (let i = 0; i < 3; i++) o.b[i] += r.tri * g[i]; }
  console.log(`\n#### ${n}  oko ${s.eye.map((x) => x.toFixed(1))}  ${s.rows.length} wywołań, ${(s.act / 1e6).toFixed(3)} mln (Babylon)`);
  for (const [q, g] of Object.entries(A)) { const l = Object.entries(g).sort((a, b) => b[1].t - a[1].t); console.log(`${q}: wywołań ${l.reduce((x, y) => x + y[1].w, 0)}, tr ${k(l.reduce((x, y) => x + y[1].t, 0))} tys. | <25 / 25-75 / >75`); for (const [kd, o] of l) console.log('  ', kd.padEnd(9), String(o.w).padStart(4), k(o.t), '|', o.b.map(k).join(' ')); }
  // drogi 1 i 2
  for (const nm of [/^props-/, /^parked/]) { const ids = [...new Set(s.rows.filter((r) => r.cele >= 2 && nm.test(r.name ?? '') && !/far/.test(r.name)).map((r) => r.id))]; if (!ids.length) continue;
    let all = 0, kadr = 0, dal = 0, kd = 0; const G = { 64: { v: 0, w: 0, n: 0, v2: 0, w2: 0 }, 32: { v: 0, w: 0, n: 0, v2: 0, w2: 0 } };
    for (const id of ids) { const g = geo(id); all += g.nT; kadr += g.kadr; dal += g.daleko; kd += g.kd; for (const S of [64, 32]) for (const c of g.T[S].values()) { const b = c.b.map((x, i) => x + (i === 1 || i === 4 ? 0 : i < 3 ? -PAD : PAD)); G[S].n++; if (boxIn(b)) { G[S].v += c.t; G[S].w++; if (boxZ(b) <= PROG) { G[S].v2 += c.t; G[S].w2++; } } } }
    console.log(`${nm}: siatek ${ids.length}, tr ${k(all)}; trójkąty w kadrze ${k(kadr)}; głębiej niż ${PROG}: ${k(dal)}, z nich w kadrze ${k(kd)}`);
    for (const S of [64, 32]) console.log(`   kafle ${S}: wszystkich ${G[S].n}; droga 1 (w kadrze): ${G[S].w} wywołań, ${k(G[S].v)} tys.; do bufora po 1+2: ${G[S].w2} wywołań, ${k(G[S].v2)} tys.`); }
}
