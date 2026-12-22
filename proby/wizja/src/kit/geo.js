// Jądro geometrii kitu PLAC: bufory według roli materiału i bryły w układzie elewacji.
// Układ elewacji (Rama): u w prawo (patrząc z zewnątrz), v w górę, w na zewnątrz od lica muru. Metry.
import { ShapeUtils, Vector2, BufferGeometry, BufferAttribute, Matrix4, Vector3 } from 'three';

class Bufor {
  constructor() { this.n = 0; this.m = 0; this.cap = 0; this.capI = 0; this.rosnij(512); this.rosnijI(1024); }
  rosnij(c) {
    const f = (A, k, s) => { const n = new A(c * k); if (s) n.set(s.subarray(0, this.n * k)); return n; };
    this.pos = f(Float32Array, 3, this.pos); this.nor = f(Int8Array, 4, this.nor); this.uv = f(Float32Array, 2, this.uv);
    this.uv1 = f(Uint16Array, 2, this.uv1); this.dane = f(Int16Array, 4, this.dane); this.cap = c;
  }
  rosnijI(c) { const n = new Uint32Array(c); if (this.idx) n.set(this.idx.subarray(0, this.m)); this.idx = n; this.capI = c; }
}

export class Sklad {
  /** @param nazwy lista ról w kolejności; role spoza listy dochodzą same */
  constructor() { this.r = {}; this.d = [0, 0, 0, 0]; }
  rola(n) { return (this.r[n] ??= new Bufor()); }
  /** Dane wierzchołka: budynek (numer), los 0..1 elementu, kondygnacja, oś. */
  dane(bud, los = 0, kond = 0, os = 0) { this.d = [bud, Math.round(los * 1000), kond, os]; return this; }
  w(b, p, n, u, v, s, t) {
    if (b.n === b.cap) b.rosnij(b.cap * 2);
    const i = b.n++;
    b.pos[i * 3] = p[0]; b.pos[i * 3 + 1] = p[1]; b.pos[i * 3 + 2] = p[2];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    b.nor[i * 4] = Math.round(n[0] / l * 127); b.nor[i * 4 + 1] = Math.round(n[1] / l * 127); b.nor[i * 4 + 2] = Math.round(n[2] / l * 127);
    b.uv[i * 2] = u; b.uv[i * 2 + 1] = v;
    b.uv1[i * 2] = Math.min(1, Math.max(0, s)) * 65535; b.uv1[i * 2 + 1] = Math.min(1, Math.max(0, t)) * 65535;
    b.dane.set(this.d, i * 4);
    return i;
  }
  t(b, i, j, k) { if (b.m + 3 > b.capI) b.rosnijI(b.capI * 2); b.idx[b.m++] = i; b.idx[b.m++] = j; b.idx[b.m++] = k; }
  /** Trójkąt z nawinięciem zgodnym z normalną pierwszego wierzchołka. */
  tz(b, i, j, k) {
    const P = b.pos, N = b.nor, a = i * 3, c = j * 3, e = k * 3;
    const x1 = P[c] - P[a], y1 = P[c + 1] - P[a + 1], z1 = P[c + 2] - P[a + 2], x2 = P[e] - P[a], y2 = P[e + 1] - P[a + 1], z2 = P[e + 2] - P[a + 2];
    const nx = N[i * 4] + N[j * 4] + N[k * 4], ny = N[i * 4 + 1] + N[j * 4 + 1] + N[k * 4 + 1], nz = N[i * 4 + 2] + N[j * 4 + 2] + N[k * 4 + 2];
    const s = (y1 * z2 - z1 * y2) * nx + (z1 * x2 - x1 * z2) * ny + (x1 * y2 - y1 * x2) * nz;
    if (s >= 0) this.t(b, i, j, k); else this.t(b, i, k, j);
  }
  /** Czworokąt w świecie: 4 punkty dookoła, normalna wspólna albo cztery; uv jako 4 pary (domyślnie metry po krawędziach). */
  quad(rola, p, n, uv, uv1) {
    const b = this.rola(rola), nn = Array.isArray(n[0]) ? n : [n, n, n, n];
    if (!uv) { const a = dl(p[0], p[1]), h = dl(p[1], p[2]); uv = [[0, 0], [a, 0], [a, h], [0, h]]; }
    const i = p.map((q, k) => this.w(b, q, nn[k], uv[k][0], uv[k][1], uv1 ? uv1[k][0] : 0, uv1 ? uv1[k][1] : 0));
    this.tz(b, i[0], i[1], i[2]); this.tz(b, i[0], i[2], i[3]);
  }
  /** Płaski wielokąt w świecie (3D, wypukły albo nie), triangulacja w rzucie na płaszczyznę normalnej. */
  wielokat(rola, pts, n, uvFn) {
    if (pts.length < 3) return;
    const b = this.rola(rola), an = n.map(Math.abs), os = an[1] >= an[0] && an[1] >= an[2] ? [0, 2] : an[0] > an[2] ? [2, 1] : [0, 1];
    const kon = pts.map((p) => new Vector2(p[os[0]], p[os[1]]));
    const tr = ShapeUtils.triangulateShape(kon, []);
    const i = pts.map((p) => { const [u, v] = uvFn ? uvFn(p) : [p[os[0]], p[os[1]]]; return this.w(b, p, n, u, v, 0, 0); });
    for (const [a, c, d] of tr) this.tz(b, i[a], i[c], i[d]);
  }
  /** Bryła obrotowa: profil [[r, y]...] od dołu, środek c w świecie, n boków; gladka uśrednia normalne łagodnych załamań. */
  toczona(rola, c, profil, n = 12, { faza = 0, sx = 1, sz = 1, plaska = false } = {}) {
    const b = this.rola(rola), N = normProfilu(profil.map(([r, y]) => [r, y]), true);
    let vv = 0;
    for (let k = 0; k + 1 < profil.length; k++) {
      const [r0, y0] = profil[k], [r1, y1] = profil[k + 1], L = Math.hypot(r1 - r0, y1 - y0);
      if (L < 1e-6) continue;
      if (plaska) {
        for (let j = 0; j < n; j++) {
          const a0 = faza + j / n * TAU, a1 = faza + (j + 1) / n * TAU, am = (a0 + a1) / 2, [nr, ny] = N[k][0], q = (r, y, a) => [c[0] + Math.cos(a) * r * sx, c[1] + y, c[2] + Math.sin(a) * r * sz];
          const szr = 2 * Math.sin(Math.PI / n) * Math.max(r0, r1), nn = [Math.cos(am) * nr, ny, Math.sin(am) * nr];
          if (r0 < 1e-5) { const i = [q(0, y0, am), q(r1, y1, a1), q(r1, y1, a0)].map((p, z) => this.w(b, p, nn, z * szr, vv + (z ? L : 0), j / n, 0)); this.tz(b, ...i); }
          else if (r1 < 1e-5) { const i = [q(r0, y0, a0), q(r0, y0, a1), q(0, y1, am)].map((p, z) => this.w(b, p, nn, z * szr, vv + (z === 2 ? L : 0), j / n, 0)); this.tz(b, ...i); }
          else this.quad(rola, [q(r0, y0, a0), q(r0, y0, a1), q(r1, y1, a1), q(r1, y1, a0)], nn, [[szr * j, vv], [szr * (j + 1), vv], [szr * (j + 1), vv + L], [szr * j, vv + L]]);
        }
      } else {
        const ring = (r, y, [nr, ny], v) => { const o = []; for (let j = 0; j <= n; j++) { const a = faza + j / n * TAU; o.push(this.w(b, [c[0] + Math.cos(a) * r * sx, c[1] + y, c[2] + Math.sin(a) * r * sz], [Math.cos(a) * nr / sx, ny, Math.sin(a) * nr / sz], j / n * TAU * Math.max(r0, r1), v, j / n, 0)); } return o; };
        const A = ring(r0, y0, N[k][0], vv), B = ring(r1, y1, N[k][1], vv + L);
        for (let j = 0; j < n; j++) { if (r0 > 1e-5) this.tz(b, A[j], A[j + 1], B[j + 1]); if (r1 > 1e-5) this.tz(b, A[j], B[j + 1], B[j]); }
      }
      vv += L;
    }
  }
  /** Rura po łamanej w świecie. r liczba albo funkcja t; n boków; zamkniete końce. */
  rura(rola, pts, r, n = 6, { konce = true, faza = 0 } = {}) {
    const b = this.rola(rola), R = typeof r === 'function' ? r : () => r, m = pts.length;
    let nor = null, s = 0; const ringi = [];
    for (let k = 0; k < m; k++) {
      const a = pts[Math.max(0, k - 1)], c = pts[Math.min(m - 1, k + 1)], t = jed(roz(c, a));
      if (!nor) nor = jed(krzyz(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      else nor = jed(roz(nor, skal(t, dot(nor, t))));
      const bi = krzyz(t, nor), rr = R(k / (m - 1)), o = [];
      if (k) s += dl(pts[k], pts[k - 1]);
      for (let j = 0; j <= n; j++) { const f = faza + j / n * TAU, d = dod(skal(nor, Math.cos(f)), skal(bi, Math.sin(f))); o.push(this.w(b, dod(pts[k], skal(d, rr)), d, j / n * TAU * rr, s, 0, 0)); }
      ringi.push(o);
      if (konce && (k === 0 || k === m - 1)) {
        const nn = k ? t : skal(t, -1), ce = this.w(b, pts[k], nn, 0, 0, 0, 0), e = [];
        for (let j = 0; j < n; j++) { const f = faza + j / n * TAU, d = dod(skal(nor, Math.cos(f)), skal(bi, Math.sin(f))); e.push(this.w(b, dod(pts[k], skal(d, rr)), nn, 0, 0, 0, 0)); }
        for (let j = 0; j < n; j++) this.tz(b, ce, e[j], e[(j + 1) % n]);
      }
    }
    for (let k = 0; k + 1 < m; k++) for (let j = 0; j < n; j++) { this.tz(b, ringi[k][j], ringi[k][j + 1], ringi[k + 1][j + 1]); this.tz(b, ringi[k][j], ringi[k + 1][j + 1], ringi[k + 1][j]); }
  }
  kula(rola, c, rx, ry = rx, rz = rx, n = 10) {
    const p = []; const m = Math.max(4, Math.round(n * 0.6));
    for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + i / m * Math.PI; p.push([Math.max(0, Math.cos(a)) * rx, Math.sin(a) * ry]); }
    p[0][0] = 0; p[m][0] = 0;
    this.toczona(rola, c, p, n, { sz: rz / rx });
  }
  /** Prostopadłościan w świecie obrócony o kąt wokół y. */
  pudlo(rola, c, sx, sy, sz, kat = 0) {
    const co = Math.cos(kat), si = Math.sin(kat), R = new Rama([c[0] - co * sx / 2, c[2] - si * sx / 2], [co, si], c[1], sx, sy);
    R.klocek(this, rola, 0, sx, 0, sy, -sz / 2, sz / 2, { tyl: true, dol: true });
  }
  trojkaty() { return Object.fromEntries(Object.entries(this.r).map(([k, b]) => [k, b.m / 3])); }
  /** BufferGeometry jednej roli. */
  geometria(rola) {
    const b = this.r[rola]; if (!b || !b.m) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(b.pos.slice(0, b.n * 3), 3));
    g.setAttribute('normal', new BufferAttribute(b.nor.slice(0, b.n * 4), 4, true));
    g.setAttribute('uv', new BufferAttribute(b.uv.slice(0, b.n * 2), 2));
    g.setAttribute('uv1', new BufferAttribute(b.uv1.slice(0, b.n * 2), 2, true));
    g.setAttribute('dane', new BufferAttribute(b.dane.slice(0, b.n * 4), 4, false));
    g.setIndex(new BufferAttribute(b.n < 65536 ? new Uint16Array(b.idx.subarray(0, b.m)) : b.idx.slice(0, b.m), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
  geometrie() { return Object.fromEntries(Object.keys(this.r).map((k) => [k, this.geometria(k)]).filter(([, g]) => g)); }
}

export const TAU = Math.PI * 2;
export const dl = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dod = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const roz = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const skal = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const krzyz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const jed = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Generator losowy z ziarnem (mulberry32). */
export const losuj = (z) => () => { z |= 0; z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const ziarno = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** Normalne segmentów profilu [[a, b]...]: para [początek, koniec] na segment; łagodne załamania (< 38°) wygładzone. */
function normProfilu(p, obrotowy = false, zamkniety = false) {
  const m = p.length, seg = [];
  let pole = 0;
  for (let i = 0; i < m; i++) { const a = p[i], c = p[(i + 1) % m]; pole += a[0] * c[1] - c[0] * a[1]; }
  // profil obrotowy biegnie z dołu do góry, strona zewnętrzna po prawej: (dy, -dr); profil listwy: strona z dala od ściany
  const zn = obrotowy ? 1 : Math.sign(pole) || 1;
  for (let i = 0; i + 1 < m; i++) { const d = [p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]], l = Math.hypot(...d) || 1; seg.push([zn * d[1] / l, -zn * d[0] / l]); }
  return seg.map((s, i) => {
    const l = (o) => (o && o[0] * s[0] + o[1] * s[1] > 0.79 ? norm2([o[0] + s[0], o[1] + s[1]]) : s);
    return [l(seg[i - 1]), l(seg[i + 1])];
  });
}
const norm2 = ([a, b]) => { const l = Math.hypot(a, b) || 1; return [a / l, b / l]; };

export class Rama {
  /** P0 = [x, Z] początku, U = jednostkowy kierunek [x, Z] w prawo patrząc z zewnątrz, y0 = poziom v=0, W×H rozmiar lica do uv1. */
  constructor(P0, U, y0, W, H) { this.P0 = P0; this.U = U; this.N = [-U[1], U[0]]; this.y0 = y0; this.W = W; this.H = H; }
  p(u, v, w = 0) { return [this.P0[0] + this.U[0] * u + this.N[0] * w, this.y0 + v, this.P0[1] + this.U[1] * u + this.N[1] * w]; }
  n(a, b, c) { return [this.U[0] * a + this.N[0] * c, b, this.U[1] * a + this.N[1] * c]; }
  /** Macierz: lokalne X → u, Y → v, Z → na zewnątrz. Tu wiesza się ornament. */
  macierz(u, v, w = 0, skala = 1) {
    const s = Array.isArray(skala) ? skala : [skala, skala, skala];
    return new Matrix4().makeBasis(new Vector3(this.U[0], 0, this.U[1]).multiplyScalar(s[0]), new Vector3(0, s[1], 0), new Vector3(this.N[0], 0, this.N[1]).multiplyScalar(s[2])).setPosition(...this.p(u, v, w));
  }
  s(u) { return u / this.W; } t(v) { return v / this.H; }
  /** Czworokąt w układzie elewacji; pts [[u,v,w]×4], nl normalna lokalna; uv w metrach (głębokość dodana do właściwej osi). */
  quad(B, rola, pts, nl, uvs) {
    const nn = Array.isArray(nl[0]) ? nl.map((x) => this.n(...x)) : this.n(...nl), n0 = Array.isArray(nl[0]) ? nl[0] : nl;
    const bok = Math.abs(n0[0]) > 0.7, pol = Math.abs(n0[1]) > 0.7;
    B.quad(rola, pts.map((q) => this.p(...q)), nn, uvs ?? pts.map(([u, v, w]) => [bok ? u + w : u, pol ? v + w : v]), pts.map(([u, v]) => [this.s(u), this.t(v)]));
  }
  klocek(B, rola, u0, u1, v0, v1, w0, w1, { tyl = false, dol = true, gora = true, lewo = true, prawo = true, faza = 0 } = {}) {
    if (faza > 0) {
      const f = faza, a = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c = [[u0 + f, v0 + f], [u1 - f, v0 + f], [u1 - f, v1 - f], [u0 + f, v1 - f]], nl = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      this.quad(B, rola, c.map(([u, v]) => [u, v, w1]), [0, 0, 1]);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        this.quad(B, rola, [[...a[i], w1 - f], [...a[j], w1 - f], [...c[j], w1], [...c[i], w1]], [nl[i][0], nl[i][1], 1]);
        if (w1 - f - w0 > 1e-3) this.quad(B, rola, [[...a[i], w0], [...a[j], w0], [...a[j], w1 - f], [...a[i], w1 - f]], [nl[i][0], nl[i][1], 0]);
      }
      return;
    }
    this.quad(B, rola, [[u0, v0, w1], [u1, v0, w1], [u1, v1, w1], [u0, v1, w1]], [0, 0, 1]);
    if (tyl) this.quad(B, rola, [[u0, v0, w0], [u1, v0, w0], [u1, v1, w0], [u0, v1, w0]], [0, 0, -1]);
    if (lewo) this.quad(B, rola, [[u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0]], [-1, 0, 0]);
    if (prawo) this.quad(B, rola, [[u1, v0, w0], [u1, v0, w1], [u1, v1, w1], [u1, v1, w0]], [1, 0, 0]);
    if (dol) this.quad(B, rola, [[u0, v0, w0], [u1, v0, w0], [u1, v0, w1], [u0, v0, w1]], [0, -1, 0]);
    if (gora) this.quad(B, rola, [[u0, v1, w0], [u1, v1, w0], [u1, v1, w1], [u0, v1, w1]], [0, 1, 0]);
  }
  /** Płaszczyzna z otworami na głębokości w. kontur i otwory: [[u,v]...]. */
  plyta(B, rola, kontur, otwory = [], w = 0, strona = 1) {
    const b = B.rola(rola), V = (o) => o.map(([u, v]) => new Vector2(u, v)), k = V(kontur), h = otwory.map(V);
    if (ShapeUtils.isClockWise(k)) k.reverse();
    for (const o of h) if (!ShapeUtils.isClockWise(o)) o.reverse();
    const tr = ShapeUtils.triangulateShape(k, h), wsz = [...k, ...h.flat()], n = this.n(0, 0, strona);
    const i = wsz.map((q) => B.w(b, this.p(q.x, q.y, w), n, q.x, q.y, this.s(q.x), this.t(q.y)));
    for (const [a, c, d] of tr) B.tz(b, i[a], i[c], i[d]);
  }
  /** Ościeże: pas od lica w0 do głębi w1 po ścieżce, normalne do środka otworu. */
  oscieze(B, rola, sciezka, w0, w1, zamkniete = false) {
    const m = sciezka.length, seg = zamkniete ? m : m - 1; let s = 0;
    const cu = sciezka.reduce((a, p) => a + p[0], 0) / m, cv = sciezka.reduce((a, p) => a + p[1], 0) / m;
    for (let i = 0; i < seg; i++) {
      const a = sciezka[i], c = sciezka[(i + 1) % m], d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d); if (l < 1e-5) continue;
      let n = [-d[1] / l, d[0] / l]; if (n[0] * (cu - (a[0] + c[0]) / 2) + n[1] * (cv - (a[1] + c[1]) / 2) < 0) n = [-n[0], -n[1]];
      this.quad(B, rola, [[a[0], a[1], w0], [c[0], c[1], w0], [c[0], c[1], w1], [a[0], a[1], w1]], [n[0], n[1], 0], [[0, s], [0, s + l], [w0 - w1, s + l], [w0 - w1, s]]);
      s += l;
    }
  }
  /**
   * Listwa: profil [[bok, w]...] ciągnięty po ścieżce [[u,v]...]; bok dodatni po LEWEJ stronie kierunku ścieżki (dla ścieżki w prawo: w górę).
   * konce: true zamyka czoła. ukos [lewy, prawy]: przesunięcie końca o ukos·w (gzyms owijający narożnik budynku).
   */
  listwa(B, rola, sciezka, profil, { zamknieta = false, konce = true, ukos = [0, 0], w0 = 0 } = {}) {
    const b = B.rola(rola), m = sciezka.length, N = normProfilu(profil), sekcje = [];
    const kier = (i) => { const a = sciezka[i], c = sciezka[(i + 1) % m], d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l, l]; };
    for (let i = 0; i < m; i++) {
      const przed = zamknieta || i > 0 ? kier((i - 1 + m) % m) : kier(i), po = zamknieta || i < m - 1 ? kier(i) : przed;
      let mx = -(przed[1] + po[1]), my = przed[0] + po[0]; const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
      const cos = Math.max(0.3, -przed[1] * mx + przed[0] * my);
      sekcje.push([sciezka[i], mx / cos, my / cos]);
    }
    const pt = (i, [bok, w]) => { const [q, mx, my] = sekcje[i]; let u = q[0] + mx * bok; if (!zamknieta && i === 0) u -= ukos[0] * w; if (!zamknieta && i === m - 1) u += ukos[1] * w; return [u, q[1] + my * bok, w + w0]; };
    let s = 0;
    for (let i = 0; i < (zamknieta ? m : m - 1); i++) {
      const j = (i + 1) % m, [du, dv, l] = kier(i); if (l < 1e-5) continue;
      let t = 0;
      for (let k = 0; k + 1 < profil.length; k++) {
        const L = Math.hypot(profil[k + 1][0] - profil[k][0], profil[k + 1][1] - profil[k][1]); if (L < 1e-6) continue;
        const nl = ([a, c]) => this.n(-dv * a, du * a, c);
        const P = [pt(i, profil[k]), pt(j, profil[k]), pt(j, profil[k + 1]), pt(i, profil[k + 1])];
        B.quad(rola, P.map((q) => this.p(...q)), [nl(N[k][0]), nl(N[k][0]), nl(N[k][1]), nl(N[k][1])], [[s, t], [s + l, t], [s + l, t + L], [s, t + L]], P.map(([u, v]) => [this.s(u), this.t(v)]));
        t += L;
      }
      s += l;
    }
    if (!zamknieta && konce) for (const [i, zn] of [[0, -1], [m - 1, 1]]) {
      if (ukos[i ? 1 : 0] !== 0) continue;
      const [du, dv] = kier(i ? m - 2 : 0), n = this.n(du * zn, dv * zn, 0), tr = ShapeUtils.triangulateShape(profil.map(([a, c]) => new Vector2(a, c)), []);
      const id = profil.map((q) => { const P = pt(i, q); return B.w(b, this.p(...P), n, q[1], q[0], this.s(P[0]), this.t(P[1])); });
      for (const [a, c, d] of tr) B.tz(b, id[a], id[c], id[d]);
    }
  }
  /** Bryła wycięta z sylwetki [[w,v]...] widzianej z boku (konsola, wspornik), grubość od u0 do u1. */
  wycinanka(B, rola, bok, u0, u1) {
    const b = B.rola(rola), N = normProfilu([...bok, bok[0]]), tr = ShapeUtils.triangulateShape(bok.map(([w, v]) => new Vector2(w, v)), []);
    for (const [u, z] of [[u0, -1], [u1, 1]]) { const n = this.n(z, 0, 0), i = bok.map(([w, v]) => B.w(b, this.p(u, v, w), n, w, v, this.s(u), this.t(v))); for (const [a, c, d] of tr) B.tz(b, i[a], i[c], i[d]); }
    for (let k = 0; k < bok.length; k++) { const a = bok[k], c = bok[(k + 1) % bok.length], n = N[k]; this.quad(B, rola, [[u0, a[1], a[0]], [u1, a[1], a[0]], [u1, c[1], c[0]], [u0, c[1], c[0]]], [[0, n[0][1], n[0][0]], [0, n[0][1], n[0][0]], [0, n[1][1], n[1][0]], [0, n[1][1], n[1][0]]]); }
  }
  /** Wycinanka w płaszczyźnie elewacji: kontur [[u,v]...], od w0 do w1, z opcjonalnymi otworami. */
  relief(B, rola, kontur, w0, w1, otwory = []) {
    this.plyta(B, rola, kontur, otwory, w1);
    for (const o of [kontur, ...otwory]) {
      const ot = o !== kontur, m = o.length, N = normProfilu([...o, o[0]]);
      for (let k = 0; k < m; k++) { const a = o[k], c = o[(k + 1) % m], z = ot ? -1 : 1, [n0, n1] = N[k]; this.quad(B, rola, [[a[0], a[1], w0], [c[0], c[1], w0], [c[0], c[1], w1], [a[0], a[1], w1]], [[n0[0] * z, n0[1] * z, 0], [n1[0] * z, n1[1] * z, 0], [n1[0] * z, n1[1] * z, 0], [n0[0] * z, n0[1] * z, 0]]); }
    }
  }
}

/** Ścieżka otworu od lewego dolnego rogu przez łuk do prawego dolnego: typ 'prosty' | 'odcinek' | 'pelny' | 'ostry'. */
export function sciezkaOtworu(u0, u1, v0, v1, typ = 'prosty', n = 10) {
  const c = (u0 + u1) / 2, r = (u1 - u0) / 2, p = [[u0, v0]];
  if (typ === 'prosty') p.push([u0, v1], [u1, v1]);
  else if (typ === 'pelny') for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); p.push([c + Math.cos(a) * r, v1 - r + Math.sin(a) * r]); }
  else if (typ === 'odcinek') { const s = r * 0.28, R = (r * r + s * s) / (2 * s), k = Math.asin(r / R); for (let i = 0; i <= n; i++) { const a = -k + 2 * k * i / n; p.push([c + Math.sin(a) * R, v1 - R + Math.cos(a) * R]); } }
  else { const h = r * 1.73; for (let i = 0; i <= n / 2; i++) { const a = Math.PI - i / (n / 2) * Math.PI / 3; p.push([u1 + Math.cos(a) * 2 * r, v1 - h + Math.sin(a) * 2 * r]); } for (let i = n / 2 - 1; i >= 0; i--) { const a = i / (n / 2) * Math.PI / 3; p.push([u0 + Math.cos(a) * 2 * r, v1 - h + Math.sin(a) * 2 * r]); } }
  p.push([u1, v0]);
  return p;
}
