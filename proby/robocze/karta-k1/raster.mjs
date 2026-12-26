// Programowy bufor głębokości 806x271 z siatek statycznych bufora: co stoi za meblami dalszymi niż próg.
import { readFileSync, existsSync } from 'node:fs';
const rd = (f, C) => { const b = readFileSync(f); return new C(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const PROG = +(process.env.PROG ?? 74.9);
for (const n of process.argv.slice(2)) { const s = JSON.parse(readFileSync(`z1/${n}.json`)), V = s.view, pr = s.proj, W = +(process.env.W ?? s.w), H = +(process.env.H ?? s.h);
  const ids = [...new Set(s.rows.filter((r) => r.cele >= 2 && r.id >= 0).map((r) => r.id))].filter((i) => existsSync(`z1/${n}-${i}-p.bin`));
  const A = new Float32Array(W * H).fill(1e9), own = new Uint8Array(W * H), B = {}; for (const S of ['tr', 64, 32]) B[S] = new Float32Array(W * H).fill(1e9);
  let zl = {}, za = 0;
  for (const id of ids) { const m = s.meta[id], p0 = rd(`z1/${n}-${id}-p.bin`, Float32Array), I = rd(`z1/${n}-${id}-i.bin`, Uint32Array), M = m.world, nV = p0.length / 3, c = new Float64Array(nV * 3), w = new Float32Array(nV * 3), meb = /^props-/.test(m.name);
    for (let i = 0; i < nV; i++) { const [x0, y0, z0] = [p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]], x = x0 * M[0] + y0 * M[4] + z0 * M[8] + M[12], y = x0 * M[1] + y0 * M[5] + z0 * M[9] + M[13], z = x0 * M[2] + y0 * M[6] + z0 * M[10] + M[14]; w[i * 3] = x; w[i * 3 + 1] = y; w[i * 3 + 2] = z;
      for (let a = 0; a < 3; a++) c[i * 3 + a] = x * V[a] + y * V[4 + a] + z * V[8 + a] + V[12 + a]; }
    // kafle: najbliższa głębokość pudła
    const far = { 64: null, 32: null }; if (meb) for (const S of [64, 32]) { const T = new Map(), key = (t) => { const [a, b, d] = [I[t], I[t + 1], I[t + 2]]; return Math.floor((w[a * 3] + w[b * 3] + w[d * 3]) / 3 / S) * 10000 + Math.floor((w[a * 3 + 2] + w[b * 3 + 2] + w[d * 3 + 2]) / 3 / S); };
      for (let t = 0; t < I.length; t += 3) { const k = key(t); let g = T.get(k); if (!g) T.set(k, (g = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (let q = 0; q < 3; q++) for (let a = 0; a < 3; a++) { const v = w[I[t + q] * 3 + a]; if (v < g[a]) g[a] = v; if (v > g[a + 3]) g[a + 3] = v; } }
      const F = new Set(); for (const [k, g] of T) { let mz = 1e9; for (let c8 = 0; c8 < 8; c8++) mz = Math.min(mz, g[c8 & 1 ? 3 : 0] * V[2] + g[c8 & 2 ? 4 : 1] * V[6] + g[c8 & 4 ? 5 : 2] * V[10] + V[14]); if (mz > PROG) F.add(k); } far[S] = (t) => F.has(key(t)); }
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3;
      if (w[a] === w[b] && w[a] === w[d] && w[a + 1] === w[b + 1] && w[a + 1] === w[d + 1] && w[a + 2] === w[b + 2] && w[a + 2] === w[d + 2]) { zl[m.name.replace(/\d.*/, '')] = (zl[m.name.replace(/\d.*/, '')] ?? 0) + 1; continue; }
      const za0 = c[a + 2], zb = c[b + 2], zc = c[d + 2]; if (za0 < 0.04 && zb < 0.04 && zc < 0.04) continue; if (za0 > 320 && zb > 320 && zc > 320) { za++; continue; }
      const poly = []; const vs = [[c[a], c[a + 1], za0], [c[b], c[b + 1], zb], [c[d], c[d + 1], zc]];
      for (let q = 0; q < 3; q++) { const u = vs[q], v = vs[(q + 1) % 3]; if (u[2] >= 0.04) poly.push(u); if ((u[2] >= 0.04) !== (v[2] >= 0.04)) { const k = (0.04 - u[2]) / (v[2] - u[2]); poly.push([u[0] + k * (v[0] - u[0]), u[1] + k * (v[1] - u[1]), 0.04]); } }
      const P = poly.map((v) => [(v[0] * pr[0] / v[2] + 1) / 2 * W, (v[1] * pr[5] / v[2] + 1) / 2 * H, 1 / v[2]]);
      const mz = Math.min(za0, zb, zc), pom = { tr: meb && mz > PROG, 64: meb && far[64](t), 32: meb && far[32](t) };
      for (let q = 1; q + 1 < P.length; q++) { const [p, r, u] = [P[0], P[q], P[q + 1]], ar = (r[0] - p[0]) * (u[1] - p[1]) - (r[1] - p[1]) * (u[0] - p[0]); if (Math.abs(ar) < 1e-12) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(p[0], r[0], u[0]) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(p[0], r[0], u[0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(p[1], r[1], u[1]) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(p[1], r[1], u[1]) - 0.5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + 0.5, Y = y + 0.5, w1 = ((X - p[0]) * (u[1] - p[1]) - (Y - p[1]) * (u[0] - p[0])) / ar, w2 = ((r[0] - p[0]) * (Y - p[1]) - (r[1] - p[1]) * (X - p[0])) / ar; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
          const z = 1 / (p[2] + w1 * (r[2] - p[2]) + w2 * (u[2] - p[2])); if (z > 320) continue; const o = y * W + x; if (z < A[o]) { A[o] = z; own[o] = meb ? 1 : 0; } for (const S of ['tr', 64, 32]) if (!pom[S] && z < B[S][o]) B[S][o] = z; } } } }
  const nz = (x) => x < 1e8; let niebo = 0, meble = 0; for (let i = 0; i < A.length; i++) { if (!nz(A[i])) niebo++; if (own[i]) meble++; }
  console.log(`## ${n} ${W}x${H}: niebo (0 w buforze) ${niebo}, piksele mebli ${meble}, z nich dalszych niż ${PROG}: ${A.reduce((k, z, i) => k + (own[i] && z > PROG && nz(z) ? 1 : 0), 0)}; trójkątów całych za 320 m: ${za}; złożonych w punkt: ${JSON.stringify(zl)}`);
  for (const S of ['tr', 64, 32]) { let zm = 0, zero = 0, bl = 0, br = 0; const D = B[S]; for (let i = 0; i < A.length; i++) { if (D[i] === A[i]) continue; zm++; if (A[i] <= PROG) bl++; if (!nz(D[i])) { zero++; } }
    console.log(`  pominięcie (${S === 'tr' ? 'każdy trójkąt za progiem' : 'kafle ' + S}): inna głębokość ${zm} px, z tego 0 zamiast mebla ${zero} px, zmienione bliżej progu ${bl}`); } }
