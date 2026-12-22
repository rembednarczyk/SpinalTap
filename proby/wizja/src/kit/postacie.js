// Seki i Ume: sylwetki z pól odległości (gładko łączone kapsuły i elipsoidy), osobna siatka na każdy materiał.
// Układ lokalny: stopy w y = 0, twarz w stronę +Z, metry. Wariant ustawia obiekt sam (pozycja i kąt w opisie).
import { Sklad, losuj } from './geo.js';

const len = Math.hypot, mieszaj = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
const kaps = (a, b, r0, r1 = r0) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return (x, y, z) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2)); return len(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - (r0 + (r1 - r0) * t); }; };
const elip = (c, r) => (x, y, z) => { const p = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]], k = len(...p), g = len(p[0] / r[0], p[1] / r[1], p[2] / r[2]) || 1; return k * (k - 1) / g; };
const suma = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = mieszaj(d, f[i](x, y, z), k); return d; };
const bez = (f, g, k = 0.01) => (x, y, z) => -mieszaj(-f(x, y, z), g(x, y, z), k);
const pod = (h) => (x, y) => y - h, nad = (h) => (x, y) => h - y;
/** Stożek o eliptycznym przekroju (spódnica, poła kurtki) wzdłuż y, z falą materiału. */
const poly = (y0, y1, r0, r1, sz, c0 = [0, 0], c1 = [0, 0], fala = 0, nf = 9) => (x, y, z) => { const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))), cx = c0[0] + (c1[0] - c0[0]) * t, cz = c0[1] + (c1[1] - c0[1]) * t, a = Math.atan2(z - cz, x - cx), r = r0 + (r1 - r0) * t + fala * (1 - t) * Math.sin(a * nf + y * 3); return Math.max((len(x - cx, (z - cz) / sz) - r) * 0.8, y0 - y, y - y1); };

/** Siatka z pola metodą „surface nets”: gładkie normalne z gradientu. */
function siatka(B, rola, f, box, h) {
  const [x0, y0, z0, x1, y1, z1] = box, nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[I(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const b = B.rola(rola), e = h * 0.6, gr = (x, y, z) => [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0; const v = (a, c, d) => V[I(i + a, j + c, k + d)], kr = (a, c) => { const p = v(...a), q = v(...c); if (p < 0 !== q < 0) { const t = p / (p - q); sx += a[0] + (c[0] - a[0]) * t; sy += a[1] + (c[1] - a[1]) * t; sz += a[2] + (c[2] - a[2]) * t; n++; } };
    for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) { kr([0, a, c], [1, a, c]); kr([a, 0, c], [a, 1, c]); kr([a, c, 0], [a, c, 1]); }
    if (n) { const p = [x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h]; id[I(i, j, k)] = B.w(b, p, gr(...p), Math.atan2(p[0], p[2]), p[1], 0, 0); }
  }
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) { const s = V[I(i, j, k)] < 0; const q = (A, C, D2, E) => { const l = [A, C, D2, E].map((p) => id[I(...p)]); if (l.some((p) => p < 0)) return; B.tz(b, l[0], l[1], l[2]); B.tz(b, l[0], l[2], l[3]); };
    if (s !== V[I(i + 1, j, k)] < 0) q([i, j - 1, k - 1], [i, j, k - 1], [i, j, k], [i, j - 1, k]); if (s !== V[I(i, j + 1, k)] < 0) q([i - 1, j, k - 1], [i, j, k - 1], [i, j, k], [i - 1, j, k]); if (s !== V[I(i, j, k + 1)] < 0) q([i - 1, j - 1, k], [i, j - 1, k], [i, j, k], [i - 1, j, k]); }
}
const twarz = (B, c, s) => { // głowa: czaszka, żuchwa, nos, uszy, szyja
  const [x, y, z] = c, f = suma(0.02 * s, elip([x, y + 0.035 * s, z - 0.012 * s], [0.074 * s, 0.092 * s, 0.09 * s]), elip([x, y - 0.03 * s, z + 0.018 * s], [0.054 * s, 0.075 * s, 0.06 * s]), kaps([x, y + 0.012 * s, z + 0.082 * s], [x, y - 0.018 * s, z + 0.096 * s], 0.008 * s, 0.012 * s), elip([x, y - 0.052 * s, z + 0.07 * s], [0.022 * s, 0.014 * s, 0.014 * s])); const uszy = (X, Y, Z) => Math.min(f(X, Y, Z), elip([x + 0.074 * s, y, z - 0.01], [0.012 * s, 0.028 * s, 0.018 * s])(X, Y, Z), elip([x - 0.074 * s, y, z - 0.01], [0.012 * s, 0.028 * s, 0.018 * s])(X, Y, Z)); return uszy; };
const reka = (p, d, s = 1) => { const q = (a, b, c) => [p[0] + a * s, p[1] + b * s, p[2] + c * s]; return suma(0.008, elip(q(0, -0.045, 0.004), [0.02 * s, 0.048 * s, 0.036 * s]), ...[0, 1, 2, 3].map((i) => kaps(q(0, -0.075, 0.024 - i * 0.016), q(-0.012 * d, -0.148 + Math.abs(i - 1.3) * 0.011, 0.024 - i * 0.017), 0.0085 * s, 0.007 * s)), kaps(q(-0.004 * d, -0.03, 0.03), q(-0.018 * d, -0.09, 0.052), 0.011 * s, 0.008 * s)); };

/** Seki: krok, ciężar na prawej nodze, głowa lekko w górę, krótka kurtka, szerokie spodnie w butach, chromowane przedramię. */
export function seki({ h = 0.011 } = {}) {
  const B = new Sklad(), g = [0.008, 1.545, 0.022]; B.dane(0);
  const bL = [0.085, 0.93, 0], kL = [0.115, 0.5, 0.075], sL = [0.115, 0.1, 0.12], bP = [-0.085, 0.93, 0], kP = [-0.1, 0.5, -0.02], sP = [-0.105, 0.1, -0.17];
  const twa = twarz(B, g, 1); siatka(B, 'skora', suma(0.015, twa, kaps([0.004, 1.38, -0.005], [0.006, 1.49, 0.005], 0.046, 0.043)), [-0.12, 1.36, -0.13, 0.13, 1.68, 0.15], h * 0.62);
  // włosy: równo cięty bob z grzywką, krótszy kark, pasmo po lewej
  const w0 = elip([g[0], g[1] + 0.045, g[2] - 0.02], [0.098, 0.105, 0.115]), bok = (z) => suma(0.03, kaps([g[0] + z * 0.075, g[1] + 0.05, g[2] - 0.02], [g[0] + z * 0.092, g[1] - 0.085, g[2] + 0.018], 0.032, 0.02), kaps([g[0] + z * 0.07, g[1] + 0.02, g[2] - 0.06], [g[0] + z * 0.072, g[1] - 0.075, g[2] - 0.055], 0.045, 0.03));
  const wl = suma(0.03, w0, bok(1), bok(-1), kaps([g[0], g[1], g[2] - 0.085], [g[0], g[1] - 0.06, g[2] - 0.078], 0.052, 0.04), kaps([g[0] - 0.05, g[1] + 0.085, g[2] + 0.075], [g[0] + 0.055, g[1] + 0.055, g[2] + 0.085], 0.022, 0.018));
  siatka(B, 'wlosy', bez(wl, elip([g[0], g[1] - 0.025, g[2] + 0.085], [0.06, 0.082, 0.075]), 0.012), [-0.17, 1.4, -0.18, 0.19, 1.72, 0.17], h * 0.62);
  const barkL = [0.165, 1.335, -0.005], lokL = [0.235, 1.08, -0.05], narL = [0.235, 0.86, 0.06], barkP = [-0.165, 1.335, -0.005], lokP = [-0.24, 1.07, -0.03], narP = [-0.225, 0.835, -0.005];
  const tulow = suma(0.05, elip([0, 1.27, -0.005], [0.165, 0.15, 0.115]), elip([0, 1.1, 0.0], [0.155, 0.16, 0.12]), kaps([-0.13, 1.345, -0.01], [0.13, 1.345, -0.01], 0.062)), rL = suma(0.03, kaps(barkL, lokL, 0.066, 0.056), kaps(lokL, narL, 0.055, 0.046)), rP = suma(0.03, kaps(barkP, lokP, 0.066, 0.056), kaps(lokP, [-0.234, 0.985, -0.024], 0.056, 0.05));
  const pola = poly(0.985, 1.2, 0.178, 0.15, 0.78, [0, 0.0], [0, 0], 0.006, 7), koln = bez(poly(1.37, 1.475, 0.092, 0.075, 0.95, [0.003, 0.0], [0.004, -0.004]), poly(1.38, 1.6, 0.078, 0.062, 0.95, [0.003, 0.0], [0.004, -0.004]), 0.004);
  const falda = (x, y, z) => 0.0035 * Math.sin(y * 62 + x * 18) * Math.sin(z * 25 + x * 31);
  const kur = suma(0.035, tulow, pola, rL, rP), kurt = suma(0.012, (x, y, z) => kur(x, y, z) + falda(x, y, z), koln); siatka(B, 'kurtka', bez(kurt, kaps([0.01, 1.42, 0.2], [0.01, 1.0, 0.2], 0.075, 0.09), 0.01), [-0.33, 0.96, -0.2, 0.33, 1.5, 0.2], h);
  for (const [a, b, r] of [[1.0, 1.03, 0.181], [1.375, 1.392, 0.1]]) siatka(B, 'akcent', poly(a, b, r, r, 0.8), [-0.22, a - 0.02, -0.2, 0.22, b + 0.02, 0.2], h);
  siatka(B, 'koszula', suma(0.04, elip([0, 1.25, 0.0], [0.13, 0.17, 0.106]), elip([0, 1.06, 0], [0.142, 0.14, 0.108])), [-0.17, 0.92, -0.14, 0.17, 1.43, 0.14], h);
  siatka(B, 'skora', reka([narL[0], narL[1] - 0.02, narL[2]], 1), [0.16, 0.66, -0.02, 0.32, 0.9, 0.16], h * 0.55);
  siatka(B, 'chrom', suma(0.006, kaps([-0.236, 0.985, -0.022], narP, 0.04, 0.031), reka([narP[0], narP[1] - 0.02, narP[2]], -1)), [-0.31, 0.64, -0.1, -0.15, 1.02, 0.1], h * 0.55);
  for (const t of [0.15, 0.4, 0.65, 0.9]) { const c = [0, 1, 2].map((i) => [-0.236, 0.985, -0.022][i] + (narP[i] - [-0.236, 0.985, -0.022][i]) * t); B.kula('chrom', c, 0.045 - t * 0.008, 0.009, 0.045 - t * 0.008, 14); }
  const sp = suma(0.045, elip([0, 0.94, -0.005], [0.158, 0.1, 0.12]), kaps(bL, kL, 0.092, 0.078), kaps(kL, [sL[0], 0.24, sL[2] - 0.008], 0.08, 0.07), kaps(bP, kP, 0.092, 0.078), kaps(kP, [sP[0], 0.24, sP[2] + 0.02], 0.08, 0.07)); siatka(B, 'spodnie', (x, y, z) => Math.max(sp(x, y, z) + 0.005 * Math.sin(y * 48 + z * 20) * Math.sin(x * 40 + y * 9), y - 1.0), [-0.24, 0.13, -0.32, 0.25, 1.03, 0.25], h);
  const but = (s, k) => suma(0.02, kaps([s[0], 0.27, s[2] - 0.012], [s[0], 0.09, s[2] - 0.01], 0.058, 0.052), kaps([s[0], 0.05, s[2] - 0.03], [s[0] + k * 0.016, 0.043, s[2] + 0.13], 0.046, 0.041)); for (const [s, k] of [[sL, 1], [sP, -1]]) { const f = but(s, k); siatka(B, 'buty', (x, y, z) => Math.max(f(x, y, z), 0.022 - y), [s[0] - 0.09, 0.0, s[2] - 0.11, s[0] + 0.09, 0.35, s[2] + 0.2], h * 0.8); const pde = suma(0.015, kaps([s[0], 0.02, s[2] - 0.035], [s[0] + k * 0.016, 0.02, s[2] + 0.135], 0.052, 0.047)); siatka(B, 'podeszwa', (x, y, z) => Math.max(pde(x, y, z), y - 0.03, -y), [s[0] - 0.09, -0.02, s[2] - 0.12, s[0] + 0.09, 0.05, s[2] + 0.21], h * 0.8); }
  // torba na pasku przez plecy
  siatka(B, 'torba', suma(0.02, elip([-0.13, 1.02, -0.15], [0.1, 0.075, 0.05]), elip([-0.1, 0.99, -0.15], [0.1, 0.06, 0.05])), [-0.28, 0.88, -0.25, 0.05, 1.14, -0.05], h);
  const ps = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = Math.PI * (0.05 + t * 1.0); ps.push([-0.13 + 0.26 * t + 0.02 * Math.sin(a), 1.05 + 0.33 * t, -(0.128 + 0.03 * Math.sin(a * 0.9))]); } B.rura('torba', ps, 0.013, 6);
  return B;
}

/** Ume: drobna, zgarbiona, chustka, fartuch, długa spódnica, miotła brzozowa w obu rękach. */
export function ume({ h = 0.011 } = {}) {
  const B = new Sklad(), g = [0, 1.33, 0.13], los = losuj(5); B.dane(0);
  siatka(B, 'skora', suma(0.015, twarz(B, g, 0.98), kaps([0, 1.18, 0.05], [0, 1.28, 0.1], 0.044)), [-0.12, 1.16, -0.02, 0.12, 1.46, 0.27], h * 0.62);
  const ch = suma(0.03, elip([0, g[1] + 0.04, g[2] - 0.018], [0.096, 0.108, 0.112]), kaps([-0.06, g[1] - 0.05, g[2] - 0.02], [0.06, g[1] - 0.05, g[2] - 0.02], 0.052), elip([0, g[1] - 0.075, g[2] - 0.105], [0.075, 0.1, 0.035])); siatka(B, 'chustka', suma(0.008, bez(ch, elip([0, g[1] - 0.022, g[2] + 0.09], [0.063, 0.088, 0.08]), 0.012), elip([0.02, g[1] - 0.105, g[2] + 0.055], [0.035, 0.02, 0.02]), elip([-0.02, g[1] - 0.105, g[2] + 0.055], [0.035, 0.018, 0.02])), [-0.14, 1.1, -0.05, 0.14, 1.52, 0.28], h * 0.62);
  const bL = [0.15, 1.12, 0.04], lL = [0.22, 0.88, 0.09], nL = [0.09, 0.93, 0.3], bP = [-0.15, 1.12, 0.04], lP = [-0.235, 0.88, 0.05], nP = [-0.06, 0.72, 0.29];
  const sw = suma(0.05, elip([0, 1.05, 0.0], [0.175, 0.17, 0.14]), elip([0, 1.12, -0.02], [0.16, 0.11, 0.13]), elip([0, 0.88, 0], [0.17, 0.14, 0.145]), kaps(bL, lL, 0.066, 0.056), kaps(lL, nL, 0.054, 0.042), kaps(bP, lP, 0.066, 0.056), kaps(lP, nP, 0.054, 0.042)); siatka(B, 'sweter', (x, y, z) => sw(x, y, z) + 0.003 * Math.sin(y * 70), [-0.33, 0.7, -0.2, 0.32, 1.26, 0.36], h);
  siatka(B, 'spodnica', poly(0.17, 0.86, 0.245, 0.15, 0.88, [0, 0.0], [0, 0.0], 0.014, 11), [-0.3, 0.14, -0.28, 0.3, 0.9, 0.28], h * 1.15);
  siatka(B, 'fartuch', (x, y, z) => Math.max(poly(0.3, 0.9, 0.243, 0.165, 0.92, [0, 0.0], [0, 0.0], 0.01, 11)(x, y, z), 0.09 - z + Math.abs(x) * 0.25), [-0.3, 0.27, 0.0, 0.3, 0.93, 0.29], h * 1.15);
  for (const z of [-1, 1]) { siatka(B, 'buty', (x, y, q) => Math.max(suma(0.02, kaps([z * 0.075, 0.18, 0], [z * 0.075, 0.06, 0.0], 0.043), kaps([z * 0.075, 0.045, -0.03], [z * 0.085, 0.04, 0.11], 0.046, 0.04))(x, y, q), -y), [z * 0.08 - 0.09, -0.03, -0.1, z * 0.08 + 0.09, 0.24, 0.19], h * 0.8); }
  const d = [nP[0] - nL[0], nP[1] - nL[1], nP[2] - nL[2]], l = len(...d), k = d.map((q) => q / l), pt = (t) => [nL[0] + k[0] * t, nL[1] + k[1] * t, nL[2] + k[2] * t];
  const t1 = (nL[1] - 0.42) / -k[1]; B.rura('drewno', [pt(-0.5), pt(t1)], 0.013, 8);
  for (const [n, z] of [[nL, 1], [nP, -1]]) siatka(B, 'skora', suma(0.01, elip(n, [0.034, 0.04, 0.034]), ...[0, 1, 2, 3].map((i) => { const c = [n[0] + k[0] * (i * 0.018 - 0.027), n[1] + k[1] * (i * 0.018 - 0.027), n[2] + 0.022]; return kaps([c[0] - 0.02 * z, c[1], c[2]], [c[0] + 0.02 * z, c[1] - 0.004, c[2] + 0.006], 0.0095); })), [n[0] - 0.07, n[1] - 0.08, n[2] - 0.07, n[0] + 0.07, n[1] + 0.08, n[2] + 0.08], h * 0.55);
  for (let i = 0; i < 110; i++) { const a = los() * Math.PI * 2, r = Math.sqrt(los()), p = pt(t1 - 0.05), e = pt(t1 + 0.42 + los() * 0.06), u = [Math.cos(a), 0, Math.sin(a)]; B.rura('rozgi', [p.map((q, j) => q + u[j] * 0.018 * r), pt(t1 + 0.12).map((q, j) => q + u[j] * 0.035 * r), e.map((q, j) => (j === 1 ? Math.max(0.01, q) : q + u[j] * (0.1 + 0.03 * los()) * r))], (t) => 0.0045 * (1 - t * 0.5), 3, { konce: false }); }
  for (const t of [0.0, 0.05, 0.1]) B.kula('sznurek', pt(t1 + t), 0.035 + t * 0.1, 0.012, 0.035 + t * 0.1, 10);
  return B;
}
