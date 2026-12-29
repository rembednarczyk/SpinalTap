// Szybki podgląd samego hologramu bez przeglądarki: node … sym.mjs <kamera> <s1,s2,...> <skala px> ; liczy też udział bieli
import { writeFileSync } from 'node:fs';
import { C } from './kam.mjs';
const R = '/home/user/SpinalTap/.claude/worktrees/karp/packages/engine/src/renderer/koi-carp/';
const { NODE_STEP, NODES, flightAt, spineAt, startAt, coversAt } = await import(R + 'carp-flight.ts');
const { planHologram } = await import(R + 'carp-hologram.ts');
const p = planHologram(); const LONG = NODE_STEP * (NODES - 1) / 1.28;
const [kam, sek, W0, stary] = process.argv.slice(2); const W = +W0, H = W * 9 / 16, c = C[kam];
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mx = (a, b, t) => a + (b - a) * t;
const eye = [c.oko.x, c.oko.y, c.oko.z], fw = unit(sub([c.cel.x, c.cel.y, c.cel.z], eye)), rt = unit(cr([0, 1, 0], fw)), up = cr(fw, rt), F = 1 / Math.tan(c.fov * Math.PI / 360) * H / 2;
const S = { t0: +(process.env.T0 ?? .5), t1: .9, base: +(process.env.BASE ?? .62), less: +(process.env.LESS ?? .75), rim: .5, more: .9, most: [1, .68, .58], far: .62, edge: .25 };
const klatki = [];
for (const s of sek.split(',')) {
  const f = flightAt(+s, false), im = new Float32Array(W * H * 3), kryte = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { const x = i % W; const rod = x % 40 < 3 && c.oko.x < 260; im.set(rod ? [.85, .6, 1] : [.2, .15, .25], 3 * i); }
  const n = spineAt(f.nose, Math.max(0, f.t)), pow = startAt(f), cov = coversAt(f);
  const V = []; for (let i = 0; i < p.position.length / 3; i++) { const q = p.position.slice(3 * i, 3 * i + 3), m = p.normal.slice(3 * i, 3 * i + 3); const u = q[0] / NODE_STEP, a = Math.max(0, Math.min(NODES - 2, Math.floor(u))), k = u - a; const g = (key) => n[a][key].map((x, j) => x * (1 - k) + n[a + 1][key][j] * k); const [P, U, O] = [g('p'), unit(g('up')), unit(g('out'))], T = unit(sub(n[a + 1].p, n[a].p));
    const w = P.map((x, j) => x + U[j] * q[1] + O[j] * q[2]), d = sub(w, eye), z = dot(d, fw); V.push({ w, turn: Math.abs(dot(T, d)) / Math.hypot(...d), n: U.map((x, j) => x * m[1] + O[j] * m[2] + T[j] * m[0]), c: p.color.slice(4 * i, 4 * i + 4), s: q[0], x: W / 2 + dot(d, rt) * F / z, y: H / 2 - dot(d, up) * F / z }); }
  for (let i = 0; i < p.index.length; i += 3) { const [a, b, d] = [0, 1, 2].map((k) => V[p.index[i + k]]); 
    const D = (b.x - a.x) * (d.y - a.y) - (d.x - a.x) * (b.y - a.y); if (D >= 0) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(a.y, b.y, d.y))); y <= Math.min(H - 1, Math.max(a.y, b.y, d.y)); y++) for (let x = Math.max(0, Math.ceil(Math.min(a.x, b.x, d.x))); x <= Math.min(W - 1, Math.max(a.x, b.x, d.x)); x++) {
      const k1 = ((x - a.x) * (d.y - a.y) - (d.x - a.x) * (y - a.y)) / D, k2 = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / D, k0 = 1 - k1 - k2; if (k0 < 0 || k1 < 0 || k2 < 0) continue;
      const I = (g) => g(a) * k0 + g(b) * k1 + g(d) * k2, w = [0, 1, 2].map((j) => I((v) => v.w[j])), N = unit([0, 1, 2].map((j) => I((v) => v.n[j]))), v = sub(eye, w), dist = Math.hypot(...v), far = st(46, 68, dist), rim = st(.62, .12, Math.abs(dot(N, v)) / dist), L = a.c[3];
      let col = [0, 1, 2].map((j) => I((v) => v.c[j])), turn = S.t0 < 1 && !stary ? st(S.t0, S.t1, I((v) => v.turn)) * st(.2, .6, col[2]) * (1 - far) : 0, A = mx(mx(.36, S.base, turn) + .25 * far + mx(.95 * (1 - S.less * turn), stary ? .95 : S.rim, far) * rim, 1, L);
      const e = stary ? 1.0 - 0.45 * (1 - .7) : 1, px = dist * .0016, bar = mx(.7, st(.1, .18, Math.abs((((I((v) => v.s) / .17) % 1) + 1) % 1 - .5)), st(.07, .03, px)); A *= stary ? e : 1 - .6 * (1 - bar) * st(.15, .6, I((v) => v.s)) * (1 - L);
      A *= pow * mx(Math.exp(-.006 * dist * .5), 1, far) * (1 + S.more * far);
      const q = far * (stary ? 1 - .5 * rim : 1 - .6 * L) * st(.2, .6, col[2]); col = col.map((x, j) => mx(x, [1, .56, .42][j], q));
      let l = col.map((x) => x * x * A * 1.25 + x * A * .12); if (!stary) l = l.map((x, j) => mx(x, Math.min(x, S.most[j]), far * (1 - L)));
      const cv = Math.min(1, A) * (stary ? mx(.25, .5, far) : mx(Math.max(cov, mx(.25, .38, st(-.2, 0, v[1] / dist))), S.far + S.edge * rim, far));
      const o = 3 * (y * W + x); for (const j of [0, 1, 2]) im[o + j] = Math.min(1, l[j] + im[o + j] * (1 - cv)); kryte[y * W + x] = 1; } }
  let b = 0, k = 0; for (let i = 0; i < W * H; i++) if (kryte[i]) { k++; if (im[3 * i] >= .92 && im[3 * i + 1] >= .92 && im[3 * i + 2] >= .92) b++; }
  console.log(s, 't', f.t.toFixed(2), 'ryba px', k, 'biel %', (100 * b / k).toFixed(1)); klatki.push(im);
}
writeFileSync('sym.f32', Buffer.concat(klatki.map((i) => Buffer.from(i.buffer)))); writeFileSync('sym.json', JSON.stringify({ W, H, n: klatki.length }));
