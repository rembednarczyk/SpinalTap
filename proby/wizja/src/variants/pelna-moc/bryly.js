// Prosty budowniczy siatek: pozycja, normalna, uv, dane (4 liczby), kolor. Jedna siatka na materiał.
import * as THREE from 'three';
export const losuj = (z) => { let a = (z * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const od = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], krz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dl = (a) => Math.hypot(...a), jed = (a) => { const l = dl(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mie = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export class Bryly {
  constructor() { this.p = []; this.n = []; this.u = []; this.d = []; this.k = []; this.i = []; this.D = [0, 0, 0, 0]; this.K = [1, 1, 1]; }
  dane(a = 0, b = 0, c = 0, e = 0) { this.D = [a, b, c, e]; return this; }
  kolor(k) { this.K = k; return this; }
  w(p, n, u, v) { const i = this.p.length / 3; this.p.push(...p); this.n.push(...n); this.u.push(u, v); this.d.push(...this.D); this.k.push(...this.K); return i; }
  /** Czworokąt a b c d przeciwnie do zegara patrząc z przodu. uv domyślnie w metrach. */
  q(a, b, c, d, uv, n) { n ??= jed(krz(od(b, a), od(d, a))); const w = dl(od(b, a)), h = dl(od(d, a)); uv ??= [[0, 0], [w, 0], [w, h], [0, h]]; const i = [a, b, c, d].map((p, k) => this.w(p, Array.isArray(n[0]) ? n[k] : n, ...uv[k])); this.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); return this; }
  /** Prostopadłościan: środek podstawy c, osie X, Y, Z (jednostkowe), wymiary. pomin: napis ze znaków -x +x -y +y -z +z pominiętych ścian. */
  box(c, [w, h, g], X = [1, 0, 0], Y = [0, 1, 0], Z = null, { dol = true, gora = true, wdl = 1, gdl = 1 } = {}) {
    Z ??= krz(X, Y); const P = (x, y, z) => { const s = y ? wdl : 1, t = y ? gdl : 1; return plus(plus(plus(c, X, x * w / 2 * s), Y, y * h), Z, z * g / 2 * t); };
    const A = [P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), P(-1, 0, -1), P(1, 0, -1), P(1, 1, -1), P(-1, 1, -1)];
    this.q(A[0], A[1], A[2], A[3]).q(A[1], A[5], A[6], A[2]).q(A[5], A[4], A[7], A[6]).q(A[4], A[0], A[3], A[7]); if (gora) this.q(A[3], A[2], A[6], A[7]); if (dol) this.q(A[4], A[5], A[1], A[0]); return this;
  }
  /** Rura po łamanej; uv.x metry wzdłuż, uv.y 0..1 dookoła. */
  rura(pts, r, n = 5) {
    let pr = null, s = 0; for (let k = 0; k < pts.length; k++) { const t = jed(od(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)])), a = jed(krz(Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], t)), b = krz(t, a), R = typeof r === 'function' ? r(k / (pts.length - 1)) : r; if (k) s += dl(od(pts[k], pts[k - 1])); const o = []; for (let j = 0; j <= n; j++) { const f = j / n * Math.PI * 2, m = plus([a[0] * Math.cos(f), a[1] * Math.cos(f), a[2] * Math.cos(f)], b, Math.sin(f)); o.push(this.w(plus(pts[k], m, R), m, s, j / n)); } if (pr) for (let j = 0; j < n; j++) this.i.push(pr[j], pr[j + 1], o[j + 1], pr[j], o[j + 1], o[j]); pr = o; } return this;
  }
  /** Bryła obrotowa: profil [[r, y]...]. */
  tocz(c, prof, n = 12) { let pr = null; prof.forEach(([r, y], k) => { const a = prof[Math.max(0, k - 1)], b = prof[Math.min(prof.length - 1, k + 1)], nr = b[1] - a[1], ny = -(b[0] - a[0]), o = []; for (let j = 0; j <= n; j++) { const f = j / n * Math.PI * 2, cs = Math.cos(f), sn = Math.sin(f); o.push(this.w([c[0] + cs * r, c[1] + y, c[2] + sn * r], jed([cs * nr, ny, sn * nr]), f * r, y)); } if (pr) for (let j = 0; j < n; j++) this.i.push(pr[j], o[j], o[j + 1], pr[j], o[j + 1], pr[j + 1]); pr = o; }); return this; }
  /** Wkleja BufferGeometry przez macierz. */
  wklej(g, m) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, o = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); this.d.push(...this.D); this.k.push(...this.K); } if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(o + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.i.push(o + i); return this; }
  geometria() { const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('dane', F(this.d, 4)); g.setAttribute('kol', F(this.k, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1)); this.p = this.n = this.u = this.d = this.k = this.i = []; return g; }
}
