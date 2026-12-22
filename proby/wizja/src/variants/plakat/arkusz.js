// Arkusz: rysunki 2D kładzione osobno na pięciu płytach drukarskich i spakowane do dwóch tekstur (RGBA: tusz, cynober, musztarda, butelka; RG: błękit, maska).
// Rysunek to funkcja (c, f, w, h): c = płótno, f('cynober') albo f(['cynober', 'blekit']) = kolor pędzla dla bieżącej płyty.
import * as THREE from 'three';
import { PLYTY } from './farby.js';
import { kontury, uprosc } from '../../kit/ornament/sdf.js';

export class Arkusz {
  constructor(rozmiar, wys = rozmiar, skala = 1) { this.W = Math.round(rozmiar * skala); this.H = Math.round(wys * skala); this.sk = skala; this.pola = new Map(); this.gotowy = null; }
  /** Dodaje rysunek w×h jednostek (w pikselach arkusza przy skali 1). Miejsce dostaje dopiero w gotowe(). */
  dodaj(id, w, h, rysuj) { const s = this.sk; this.pola.set(id, { id, x: 0, y: 0, w: Math.ceil(w * s), h: Math.ceil(h * s), lw: w, lh: h, rysuj }); }
  /** Układanie „linia dachów”: od najwyższych, zawsze w najniższe wolne miejsce. */
  uloz() { const p = Math.ceil(5 * this.sk), sky = [[0, 0, this.W]]; for (const q of [...this.pola.values()].sort((a, b) => b.h - a.h)) { const w = q.w + p * 2, h = q.h + p * 2; let naj = null; for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + w > this.W) break; let y = 0; for (let j = i; j < sky.length && sky[j][0] < x + w; j++) y = Math.max(y, sky[j][1]); if (!naj || y < naj[1]) naj = [x, y]; } if (!naj || naj[1] + h > this.H) throw new Error(`arkusz pełny: ${q.id} ${naj?.[1] + h}/${this.H}`); const [x, y] = naj; q.x = x + p; q.y = y + p; const n = []; for (const [a, b, c] of sky) { const e = a + c; if (e <= x || a >= x + w) n.push([a, b, c]); else { if (a < x) n.push([a, b, x - a]); if (e > x + w) n.push([x + w, b, e - x - w]); } } n.push([x, y + h, w]); n.sort((a, b) => a[0] - b[0]); sky.splice(0, sky.length, ...n); } }
  /** Prostokąt uv [u0, v0, du, dv]; v rośnie w górę. */
  uv(id) { const q = this.pola.get(id); return [q.x / this.W, 1 - (q.y + q.h) / this.H, q.w / this.W, q.h / this.H]; }
  gotowe() {
    this.uloz();
    const { W, H } = this, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 2);
    const przebieg = (kol, kan, T, st) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); for (const q of this.pola.values()) { c.save(); c.beginPath(); c.rect(q.x - 3, q.y - 3, q.w + 6, q.h + 6); c.clip(); c.translate(q.x, q.y); c.scale(this.sk, this.sk); c.lineCap = 'round'; c.lineJoin = 'round'; q.rysuj(c, kol, q.lw, q.lh); c.restore(); } const d = c.getImageData(0, 0, W, H).data; for (let y = 0; y < H; y++) { let i = y * W * 4, o = (H - 1 - y) * W * st + kan; for (let x = 0; x < W; x++, i += 4, o += st) T[o] = d[i]; } };
    PLYTY.forEach((pl, n) => { const f = (k) => ((Array.isArray(k) ? k.includes(pl) : k === pl) ? '#fff' : '#000'); przebieg(f, n < 4 ? n : 0, n < 4 ? A : B, n < 4 ? 4 : 2); }); przebieg(() => '#fff', 1, B, 2); this.maska = B;
    const mk = (d, f) => { const t = new THREE.DataTexture(d, W, H, f); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
    this.gotowy = { a: mk(A, THREE.RGBAFormat), b: mk(B, THREE.RGFormat) }; return this.gotowy;
  }
}
/** Kwadrat odległości do najbliższej komórki o wartości cel (Felzenszwalb i Huttenlocher). */
function edt(m, w, h, cel) {
  const INF = 1e12, d = new Float64Array(w * h); for (let i = 0; i < d.length; i++) d[i] = m[i] === cel ? 0 : INF; const n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const jeden = (N, od, kr) => { for (let q = 0; q < N; q++) f[q] = d[od + q * kr]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < N; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; d[od + q * kr] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let x = 0; x < w; x++) jeden(h, x, w); for (let y = 0; y < h; y++) jeden(w, y * w, 1); return d;
}
const polePow = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
const wSrodku = (p, x, y) => { let w = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) w = !w; return w; };
/** Kształty (z dziurami) z pola odległości na poziomie d; tol: jak grubo tną nożyczki. */
export function ksztalty(pole, d = 0, tol = 0.5, min = 0) {
  const ks = kontury((x, y) => pole.f(x, y) - d, pole.x0, pole.y0, pole.x1, pole.y1, pole.k * 1.15).map((k) => uprosc([...k, k[0]], tol).slice(0, -1)).filter((k) => k.length > 2 && Math.abs(polePow(k)) > min);
  const zew = ks.filter((k) => polePow(k) > 0), dz = ks.filter((k) => polePow(k) <= 0); // kontury mają wnętrze po lewej
  return zew.map((k) => ({ k, dziury: dz.filter((h) => wSrodku(k, h[0][0], h[0][1]) && !zew.some((q) => q !== k && Math.abs(polePow(q)) < Math.abs(polePow(k)) && wSrodku(q, h[0][0], h[0][1]) && wSrodku(k, q[0][0], q[0][1]))) }));
}
/**
 * Kartka o grubości gr z kształtów w układzie rysunku (y w dół). mapa(x, y) → [X, Y] w metrach, uv(x, y) → [u, v]. Lico ku +z na wysokości z + gr.
 * Atrybuty: position, normal, uv, dane (x: 1 na krawędzi kartki).
 */
export function kartka(ksz, { gr = 0.02, z = 0, mapa = (x, y) => [x, -y], uv = () => [0, 0], tyl = true } = {}) {
  const P = [], N = [], U = [], D = [], I = []; const v2 = (p) => ({ x: p[0], y: p[1] });
  for (const { k, dziury } of ksz) {
    const M = (r) => r.map((p) => mapa(p[0], p[1])); let zw = M(k), kz = k; if (polePow(zw) < 0) { zw = zw.slice().reverse(); kz = k.slice().reverse(); } const dz = [], dk = []; for (const h of dziury) { let m = M(h), q = h; if (polePow(m) > 0) { m = m.slice().reverse(); q = h.slice().reverse(); } dz.push(m); dk.push(q); }
    const tr = THREE.ShapeUtils.triangulateShape(zw.map((p) => new THREE.Vector2(...p)), dz.map((h) => h.map((p) => new THREE.Vector2(...p)))), all = [...zw, ...dz.flat()], src = [...kz, ...dk.flat()];
    for (const s of tyl ? [1, -1] : [1]) { const o = P.length / 3; all.forEach((p, i) => { P.push(p[0], p[1], s > 0 ? z + gr : z); N.push(0, 0, s); U.push(...uv(src[i][0], src[i][1])); D.push(0, 0, 0, 0); }); for (const t of tr) s > 0 ? I.push(o + t[0], o + t[1], o + t[2]) : I.push(o + t[0], o + t[2], o + t[1]); }
    if (gr > 0) for (const [r, sr] of [[zw, kz], ...dz.map((h, i) => [h, dk[i]])]) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, o = P.length / 3, ua = uv(sr[i][0], sr[i][1]); P.push(a[0], a[1], z, b[0], b[1], z, b[0], b[1], z + gr, a[0], a[1], z + gr); for (let q = 0; q < 4; q++) { N.push(nx, ny, 0); U.push(ua[0], ua[1]); D.push(1, 0, 0, 0); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('dane', new THREE.Float32BufferAttribute(D, 4)); g.setIndex(I); return g;
}
/** Skleja kartki w jedną bryłę; lista [[geometria, Matrix4, dane?]]. dane = [y, z, w] dopisane do atrybutu. */
export function sklejKartki(lista) {
  let nv = 0, ni = 0; for (const [g] of lista) { nv += g.attributes.position.count; ni += g.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), D = new Float32Array(nv * 4), I = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, q = 0;
  for (const [g, m, d] of lista) { const a = g.attributes, n = a.position.count; if (m) nm.getNormalMatrix(m); for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i); if (m) v.applyMatrix4(m); v.toArray(P, (o + i) * 3); v.fromBufferAttribute(a.normal, i); if (m) v.applyMatrix3(nm).normalize(); v.toArray(N, (o + i) * 3); if (a.uv) { U[(o + i) * 2] = a.uv.getX(i); U[(o + i) * 2 + 1] = a.uv.getY(i); } D[(o + i) * 4] = a.dane ? a.dane.getX(i) : 0; for (let e = 1; e < 4; e++) D[(o + i) * 4 + e] = d ? d[e - 1] ?? 0 : a.dane ? a.dane.array[i * 4 + e] : 0; } const od = m && m.determinant() < 0; for (let i = 0; i < g.index.count; i += 3) { const [x, y, z] = [0, 1, 2].map((e) => g.index.getX(i + e) + o); I[q++] = x; I[q++] = od ? z : y; I[q++] = od ? y : z; } o += n; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); r.setAttribute('dane', new THREE.BufferAttribute(D, 4)); r.setIndex(new THREE.BufferAttribute(I, 1)); return r;
}
/** Pole odległości z samej sylwetki; r = [x0, y0, x1, y1] w układzie z osią y w GÓRĘ, k = bok komórki. Rysunek dostaje drugi kolor, który wycina. */
export function poleRysunku(rysuj, r, k = 2) {
  const m = k * 3, x0 = r[0] - m, y0 = r[1] - m, w = Math.ceil((r[2] - r[0] + 2 * m) / k), h = Math.ceil((r[3] - r[1] + 2 * m) / k), S = 2, cv = document.createElement('canvas'); cv.width = w * S; cv.height = h * S; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, w * S, h * S); c.scale(S / k, S / k); c.translate(-x0, -y0); c.fillStyle = '#fff'; rysuj(c, '#000');
  const d = c.getImageData(0, 0, w * S, h * S).data, W = w * S, H = h * S, wn = new Uint8Array(W * H); for (let i = 0; i < wn.length; i++) wn[i] = d[i * 4] > 127 ? 1 : 0; const a = edt(wn, W, H, 1), b = edt(wn, W, H, 0), P = new Float32Array(W * H), kk = k / S; for (let i = 0; i < P.length; i++) P[i] = (Math.sqrt(a[i]) - Math.sqrt(b[i])) * kk;
  return { f: (x, y) => { const u = Math.max(0, Math.min(W - 1.001, (x - x0) / kk - 0.5)), v = Math.max(0, Math.min(H - 1.001, (y - y0) / kk - 0.5)), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * W + i; return (P[o] * (1 - p) + P[o + 1] * p) * (1 - q) + (P[o + W] * (1 - p) + P[o + W + 1] * p) * q; }, x0: r[0] - m + k, y0: r[1] - m + k, x1: r[2] + m - k, y1: r[3] + m - k, k };
}
