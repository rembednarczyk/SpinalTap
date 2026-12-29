import { writeFileSync } from 'node:fs';
const R = '/tmp/claude-0/s/999399459739/scratchpad/v-karp/packages/engine/src/renderer/koi-carp/';
const { FLIGHT, NODE_STEP, NODES, flightAt, spineAt, SWIM } = await import(R + 'carp-flight.ts');
const { planHologram } = await import(R + 'carp-hologram.ts');
const p = planHologram(), P = [];
for (let i = 0; i < p.index.length; i += 3) { const v = [0, 1, 2].map((k) => p.position.slice(3 * p.index[i + k], 3 * p.index[i + k] + 3));
  const L = Math.max(...[[0, 1], [1, 2], [0, 2]].map(([a, b]) => Math.hypot(...[0, 1, 2].map((c) => v[a][c] - v[b][c])))), n = Math.max(1, Math.ceil(L / .12));
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) P.push([0, 1, 2].map((c) => v[0][c] + (v[1][c] - v[0][c]) * a / n + (v[2][c] - v[0][c]) * b / n)); }
let s0 = 1320; while (!flightAt(s0, false)) s0 += .01; const T = [], out = [];
for (let s = s0; ; s += .25) { const f = flightAt(s, false); if (!f || f.t >= FLIGHT.swim) break; if (f.t < 0) continue; const n = spineAt(f.nose, f.t); T.push([s, f.t, f.apart, ...SWIM.point(f.nose)]);
  for (const q of P) { const u = q[0] / NODE_STEP, a = Math.max(0, Math.min(NODES - 2, Math.floor(u))), k = u - a; for (const c of [0, 1, 2]) { const m = (key) => n[a][key][c] * (1 - k) + n[a + 1][key][c] * k; out.push(m('p') + m('up') * q[1] + m('out') * q[2]); } } }
writeFileSync('ryba.f32', Buffer.from(new Float32Array(out).buffer)); writeFileSync('ryba.json', JSON.stringify({ T, n: P.length, s0 }));
console.log('fala od', s0.toFixed(2), 'start lotu', (s0 + FLIGHT.wave).toFixed(2), 'koniec', (s0 + FLIGHT.wave + FLIGHT.swim).toFixed(2), 'punktow', P.length);
