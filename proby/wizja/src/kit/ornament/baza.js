// Podstawy zestawu ORNAMENT: losowość z ziarnem, zlew geometrii wg roli, przeciąganie profilu po linii.
import * as THREE from 'three';

export function los(ziarno = 1) {
  let a = (ziarno * 2654435761) >>> 0 || 1;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.od = (x, y) => x + (y - x) * f();
  f.calk = (n) => Math.floor(f() * n);
  f.z = (tab) => tab[Math.floor(f() * tab.length)];
  return f;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const klamra = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const gladko = (a, b, x) => { const t = klamra((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Szum wartości 3D 0..1, powtarzalny. */
export function szum(x, y = 0, z = 0) {
  const h = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k);
  return lerp(lerp(lerp(h(i, j, k), h(i + 1, j, k), u), lerp(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
    lerp(lerp(h(i, j, k + 1), h(i + 1, j, k + 1), u), lerp(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w);
}

/** Macierz z położenia, obrotu (Euler) i skali. */
export function mac(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
}

/** Macierz z osi: X = os, Z = przód. */
export function macOsie(p, x, y, z, s = 1) {
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.scale(new THREE.Vector3(s, s, s)); m.setPosition(p); return m;
}

/** Domyślne materiały wg roli. Wariant podmienia je przez `ustawMaterialy`. */
const DOMYSLNE = {
  mur: { color: 0xb9ab95, roughness: 0.92 },
  stiuk: { color: 0xe6dcc6, roughness: 0.7 },
  kamien: { color: 0xa79c8b, roughness: 0.85 },
  zloto: { color: 0xd6a24a, roughness: 0.32, metalness: 0.9 },
  zelazo: { color: 0x23211f, roughness: 0.5, metalness: 0.7 },
  zielen: { color: 0x4a6b45, roughness: 0.8, side: THREE.DoubleSide },
  grona: { color: 0x5b3350, roughness: 0.35 },
  korpus: { color: 0x9c9384, roughness: 0.9 },
  stropy: { color: 0xc9bea9, roughness: 0.8 },
  nisze: { color: 0x7a6f61, roughness: 0.9, side: THREE.DoubleSide },
  postacie: { color: 0xbfb096, roughness: 0.6 },
  listwy: { color: 0xe2cfa0, roughness: 0.42, metalness: 0.45 },
  okna: { color: 0x2b3036, roughness: 0.25, metalness: 0.3 },
  swiatla: { color: 0xe0a060, emissive: 0xffa94d, emissiveIntensity: 0.9 },
  liny: { color: 0x3a3733, roughness: 0.7 },
  szklo: { color: 0xffe9c8, emissive: 0xffc27a, emissiveIntensity: 0.9, roughness: 0.3 },
  pojazdy: { color: 0xb3202a, roughness: 0.45 },
  ptaki: { color: 0x1b1b1d, side: THREE.DoubleSide },
  tarcza: { color: 0xc9b48a, roughness: 0.6 },
  koziol: { color: 0xeee6d6, roughness: 0.55 },
  oko: { color: 0x15120f, roughness: 0.2 },
  pien: { color: 0x5d6b45, roughness: 0.85 },
  glowa: { color: 0xcfc3ab, roughness: 0.6 },
  drzewa: { color: 0x48603f, roughness: 0.9 },
  domy: { color: 0xcdb48c, roughness: 0.85 },
  dachy: { color: 0x7d3f2c, roughness: 0.8 },
};
export function materialDomyslny(rola) {
  const m = new THREE.MeshStandardMaterial(DOMYSLNE[rola] || DOMYSLNE.mur);
  m.name = rola; return m;
}

/**
 * Zestaw: zbiera geometrie wg nazwy części i skleja każdą część w jedną siatkę.
 * z.dodaj('stiuk', geometria, macierz); z.egz('okna', geometria, [macierze], {aLos: Float32Array}); z.gotowe()
 */
export class Zestaw {
  constructor(nazwa = 'ornament') { this.nazwa = nazwa; this.czesci = new Map(); this.instancje = []; this.kotwice = {}; this.dodatki = []; this.macierz = null; }
  dodaj(rola, geom, m = null, id = null) {
    if (!geom) return this;
    if (geom instanceof Zestaw) throw new Error('użyj wstaw()');
    let mm = m;
    if (this.macierz) mm = m ? this.macierz.clone().multiply(m) : this.macierz;
    if (!this.czesci.has(rola)) this.czesci.set(rola, []);
    this.czesci.get(rola).push([geom, mm, id]);
    return this;
  }
  /** Wstawia cały inny zestaw z macierzą (bez kopiowania geometrii). */
  wstaw(inny, m, role = null) {
    for (const [rola, lista] of inny.czesci) for (const [g, mm, id] of lista) {
      const k = mm ? m.clone().multiply(mm) : m;
      this.dodaj(role ? (role[rola] ?? rola) : rola, g, k, id);
    }
    for (const i of inny.instancje) this.instancje.push({ ...i, rola: role ? (role[i.rola] ?? i.rola) : i.rola, macierze: i.macierze.map((x) => (this.macierz ? this.macierz.clone().multiply(m) : m).clone().multiply(x)) });
    return this;
  }
  egz(rola, geom, macierze, atrybuty = {}, nazwa = rola) { if (macierze.length) this.instancje.push({ rola, geom, macierze, atrybuty, nazwa }); return this; }
  obiekt(nazwa, obj) { this.dodatki.push([nazwa, obj]); return this; }
  geometria(rola) { const l = this.czesci.get(rola); return l ? sklej(l) : null; }
  gotowe(materialy = {}) {
    const grupa = new THREE.Group(); grupa.name = this.nazwa;
    const czesci = {}; let trojkaty = 0;
    const mat = {}; const daj = (r) => (mat[r] ||= materialy[r] || materialDomyslny(r));
    for (const [rola, lista] of this.czesci) {
      const g = sklej(lista); if (!g.index?.count) continue;
      const mesh = new THREE.Mesh(g, daj(rola)); mesh.name = rola; mesh.castShadow = mesh.receiveShadow = true;
      czesci[rola] = mesh; grupa.add(mesh); trojkaty += g.index.count / 3;
    }
    for (const { rola, geom, macierze, atrybuty, nazwa } of this.instancje) {
      const g = geom.clone();
      for (const k in atrybuty) { const a = atrybuty[k]; g.setAttribute(k, new THREE.InstancedBufferAttribute(a, a.length / macierze.length)); }
      const mesh = new THREE.InstancedMesh(g, daj(rola), macierze.length);
      macierze.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.castShadow = mesh.receiveShadow = true;
      let n = nazwa, i = 2; while (czesci[n]) n = nazwa + i++;
      mesh.name = n; mesh.userData.rola = rola; czesci[n] = mesh; grupa.add(mesh);
      trojkaty += macierze.length * (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
    for (const [n, o] of this.dodatki) { o.name = n; czesci[n] = o; grupa.add(o); o.traverse((c) => { if (c.geometry && c.isMesh) trojkaty += (c.count ?? 1) * (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; }); }
    const wynik = {
      group: grupa, czesci, kotwice: this.kotwice, trojkaty: Math.round(trojkaty),
      /** {rola: material}: rola albo nazwa części; '*' dla pozostałych. */
      ustawMaterialy(mapa) { for (const n in czesci) { const o = czesci[n]; const m = mapa[n] || mapa[o.userData.rola] || mapa['*']; if (m && o.isMesh) o.material = m; else if (m) o.traverse((c) => { if (c.isMesh) c.material = m; }); } return wynik; },
      update() {},
      dispose() { grupa.traverse((o) => { o.geometry?.dispose(); o.dispose?.(); }); },
    };
    return wynik;
  }
}

/** Skleja [geometria, macierz][] w jedną BufferGeometry z position, normal, uv i indeksem. */
export function sklej(lista) {
  let nv = 0, ni = 0; const maId = lista.some((x) => x[2] != null);
  for (const [g] of lista) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni), D = maId ? new Float32Array(nv) : null;
  let ov = 0, oi = 0; const nm = new THREE.Matrix3();
  for (const [g, m, id] of lista) {
    const p = g.attributes.position.array, c = g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal.array, u = g.attributes.uv?.array;
    if (m) {
      const e = m.elements, q = nm.getNormalMatrix(m).elements;
      for (let i = 0; i < c; i++) {
        const a = i * 3, b = (ov + i) * 3, x = p[a], y = p[a + 1], z = p[a + 2], nx = n[a], ny = n[a + 1], nz = n[a + 2];
        P[b] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[b + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[b + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const X = q[0] * nx + q[3] * ny + q[6] * nz, Y = q[1] * nx + q[4] * ny + q[7] * nz, Z = q[2] * nx + q[5] * ny + q[8] * nz, L = Math.hypot(X, Y, Z) || 1;
        N[b] = X / L; N[b + 1] = Y / L; N[b + 2] = Z / L;
      }
    } else { P.set(p.subarray(0, c * 3), ov * 3); N.set(n.subarray(0, c * 3), ov * 3); }
    if (u) U.set(u.subarray(0, c * 2), ov * 2); if (D) D.fill(id ?? -1, ov, ov + c);
    const lustro = m && m.determinant() < 0, cnt = g.index ? g.index.count : c, ix = g.index?.array;
    for (let i = 0; i < cnt; i += 3) {
      const a = ix ? ix[i] : i, b = ix ? ix[i + 1] : i + 1, d = ix ? ix[i + 2] : i + 2;
      I[oi++] = ov + a; I[oi++] = ov + (lustro ? d : b); I[oi++] = ov + (lustro ? b : d);
    }
    ov += c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (D) g.setAttribute('aId', new THREE.BufferAttribute(D, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}

/* ---------- Profile listew ---------- */
// Profil: punkty [s, h], s w -0.5..0.5 szerokości, h w 0..1 wysokości. Załamania > 40° dostają ostrą krawędź.
const luk = (x0, y0, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 1]; });
export const PROFILE = {
  /** Lubelska listwa: dwie półki po bokach i wypukły wałek pośrodku. */
  zebro: [[-0.5, 0], [-0.5, 0.34], [-0.36, 0.42], [-0.3, 0.2], [-0.2, 0.62], [-0.1, 0.92], [0, 1], [0.1, 0.92], [0.2, 0.62], [0.3, 0.2], [0.36, 0.42], [0.5, 0.34], [0.5, 0]],
  /** Dwa wałki z rowkiem na perełki. */
  podwojna: [[-0.5, 0], [-0.47, 0.55], [-0.36, 0.95], [-0.24, 0.95], [-0.15, 0.5], [0, 0.38], [0.15, 0.5], [0.24, 0.95], [0.36, 0.95], [0.47, 0.55], [0.5, 0]],
  /** Tania: trapez z grzbietem, na daleko i na telefon. */
  prosta: [[-0.5, 0], [-0.3, 0.8], [0, 1], [0.3, 0.8], [0.5, 0]],
  /** Najtańsza: daszek, do sieci w skali megabudowli. */
  daszek: [[-0.5, 0], [0, 1], [0.5, 0]],
  /** Płaskownik kuty. */
  plaska: [[-0.5, 0], [-0.5, 1], [0.5, 1], [0.5, 0]],
  /** Pełny wałek (pędy, liny, rury): zamknięty okrąg. */
  walek: luk(0, 0.5, 0.5, -Math.PI / 2, -Math.PI * 2.5, 8),
};

const _prof = new Map();
function profilPrzygotuj(pr) {
  if (_prof.has(pr)) return _prof.get(pr);
  const pk = [];                       // {s,h,ns,nh}; pary przy ostrych krawędziach
  const nor = pr.slice(0, -1).map((a, i) => { const b = pr[i + 1], ds = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(ds, dh) || 1; return [-dh / l, ds / l]; });
  const segs = [];
  for (let i = 0; i < nor.length; i++) {
    const n = nor[i], p = nor[i - 1], q = nor[i + 1];
    const mix = (o) => { if (!o || o[0] * n[0] + o[1] * n[1] < 0.55) return n; const x = o[0] + n[0], y = o[1] + n[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const a = mix(p), b = mix(q);
    segs.push([pk.length, pk.length + 1]);
    pk.push({ s: pr[i][0], h: pr[i][1], n: a }, { s: pr[i + 1][0], h: pr[i + 1][1], n: b });
  }
  const w = { pk, segs }; _prof.set(pr, w); return w;
}

/**
 * Mapa powierzchni: (u, v, h, cel) => cel.p. Pochodne liczone różnicowo, więc działa każda gładka funkcja.
 * mapaPlaska(): płaszczyzna xy, h ku +z. mapaLuk(r): walec o osi x (sklepienie, patrz od dołu: `wklesla`).
 */
export const mapy = {
  plaska: () => (u, v, h, o) => o.set(u, v, h),
  /** Kolebka: v biegnie po łuku o promieniu r, h w stronę osi (wnętrze). */
  kolebka: (r) => (u, v, h, o) => { const a = v / r; return o.set(u, Math.cos(a) * (r - h), -Math.sin(a) * (r - h)); },
  /** Walec stojący, widok z zewnątrz: u po obwodzie, v w górę. */
  walec: (r) => (u, v, h, o) => { const a = u / r; return o.set(Math.sin(a) * (r + h), v, Math.cos(a) * (r + h)); },
  /** Ściana wklęsła (widz w środku łuku o promieniu r), z=0 pośrodku. */
  wklesla: (r) => (u, v, h, o) => { const a = u / r; return o.set(Math.sin(a) * (r - h), v, r - Math.cos(a) * (r - h)); },
  /** Czasza: u, v w metrach od wierzchołka; h na zewnątrz. */
  czasza: (r) => (u, v, h, o) => { const d = Math.hypot(u, v) || 1e-6, a = d / r, s = Math.sin(a) * (r + h) / d; return o.set(u * s, Math.cos(a) * (r + h), -v * s); },
  /** Dowolna funkcja punktu f(u, v, o) z normalną liczoną numerycznie. */
  zFunkcji: (f, eps = 0.01) => { const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); return (u, v, h, o) => { f(u, v, o); if (h) { f(u + eps, v, a); f(u, v + eps, b); f(u - eps, v, c); a.sub(c); f(u, v - eps, c); b.sub(c); a.cross(b).normalize(); o.addScaledVector(a, h); } return o; }; },
};

/**
 * Przeciąga profil po liniach. linie: [{ p: [[x,y],...], zamk, w?, sz?: number[] }]
 * szer, wys w metrach; mapa z `mapy`; krok: zagęszczanie na krzywych powierzchniach (0 = bez).
 */
export function przeciagnij(linie, { szer = 0.12, wys = 0.06, profil = PROFILE.zebro, mapa = mapy.plaska(), krok = 0, z0 = 0, czapki = true } = {}) {
  const { pk, segs } = profilPrzygotuj(profil), np = pk.length;
  const P = [], N = [], U = [], I = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), nn = new THREE.Vector3(), tu = new THREE.Vector3(), tv = new THREE.Vector3();
  const pierscien = (x, y, tx, ty, mit, sx, sy, W, H, s) => {
    // baza powierzchni
    const e = Math.max(W * 0.25, 1e-4), i0 = P.length / 3;
    mapa(x + e, y, z0, a); mapa(x - e, y, z0, b); tu.subVectors(a, b).multiplyScalar(0.5 / e);
    mapa(x, y + e, z0, c); mapa(x, y - e, z0, d); tv.subVectors(c, d).multiplyScalar(0.5 / e);
    nn.crossVectors(tu, tv).normalize();
    for (let k = 0; k < np; k++) {
      const q = pk[k];
      mapa(x + sx * q.s * W * mit, y + sy * q.s * W * mit, z0 + q.h * H, a); P.push(a.x, a.y, a.z);
      // bok prostopadły do kierunku tx,ty (nie do ukosu), żeby cieniowanie w narożu było ostre
      const bx = -ty, by = tx, asp = W / H; // korekta normalnej na proporcje listwy
      let ns = q.n[0], nh = q.n[1] * asp; const l = Math.hypot(ns, nh) || 1; ns /= l; nh /= l;
      b.copy(tu).multiplyScalar(bx).addScaledVector(tv, by).normalize().multiplyScalar(ns).addScaledVector(nn, nh).normalize();
      N.push(b.x, b.y, b.z); U.push(s, q.s + 0.5);
    }
    return i0;
  };
  for (const L of linie) {
    let pts = L.p; if (pts.length < 2) continue;
    if (krok > 0) pts = zagesc(pts, krok, L.zamk);
    const n = pts.length, zam = !!L.zamk, sz = krok > 0 && L.sz ? null : L.sz, W0 = szer * (L.w ?? 1), H = wys * (L.h ?? 1);
    let s = 0, poprz = -1, pierw = -1; const ile = zam ? n + 1 : n;
    for (let j = 0; j < ile; j++) {
      const i = j % n, p = pts[i], A = zam || i > 0 ? pts[(i - 1 + n) % n] : null, B = zam || i < n - 1 ? pts[(i + 1) % n] : null;
      let ax = 0, ay = 0, cx = 0, cy = 0;
      if (A) { ax = p[0] - A[0]; ay = p[1] - A[1]; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l; if (j) s += l; }
      if (B) { cx = B[0] - p[0]; cy = B[1] - p[1]; const l = Math.hypot(cx, cy) || 1; cx /= l; cy /= l; }
      if (!A) { ax = cx; ay = cy; } if (!B) { cx = ax; cy = ay; }
      let mx = ax + cx, my = ay + cy, ml = Math.hypot(mx, my); if (ml < 1e-3) { mx = cx; my = cy; ml = 1; } mx /= ml; my /= ml;
      const cosp = Math.max(0.3, mx * ax + my * ay), mit = 1 / cosp, dot = ax * cx + ay * cy, W = W0 * (sz ? sz[i] : 1);
      const HH = H * (sz ? 0.35 + 0.65 * sz[i] : 1);
      let r0, r1;
      if (dot > 0.86) r0 = r1 = pierscien(p[0], p[1], mx, my, mit, -my, mx, W, HH, s);
      else { r0 = pierscien(p[0], p[1], ax, ay, mit, -my, mx, W, HH, s); r1 = pierscien(p[0], p[1], cx, cy, mit, -my, mx, W, HH, s); }
      if (poprz >= 0) for (const [k, l] of segs) { const q = poprz + k, r = poprz + l, t = r0 + k, v = r0 + l; I.push(q, r, t, t, r, v); }
      if (pierw < 0) pierw = r1; poprz = r1;
      if (czapki && !zam && (j === 0 || j === n - 1)) { const z = j ? r0 : r1; for (let k = 1; k < segs.length - 1; k++) { const q = z, r = z + segs[k][0], t = z + segs[k][1]; j ? I.push(q, r, t) : I.push(q, t, r); } }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  // Zwrot trójkątów zgodny z normalną (mapy bywają lustrzane)
  let zg = 0; for (let q = 0; q < Math.min(I.length, 600); q += 3) { a.fromArray(P, I[q] * 3); b.fromArray(P, I[q + 1] * 3); c.fromArray(P, I[q + 2] * 3); b.sub(a); c.sub(a); b.cross(c); d.fromArray(N, I[q] * 3); zg += Math.sign(b.dot(d)); }
  if (zg < 0) for (let q = 0; q < I.length; q += 3) { const t = I[q + 1]; I[q + 1] = I[q + 2]; I[q + 2] = t; }
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); return g;
}

export function zagesc(pts, krok, zam) {
  const w = [], n = pts.length;
  for (let i = 0; i < (zam ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(l / krok)); for (let j = 0; j < k; j++) w.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]); }
  if (!zam) w.push(pts[n - 1]); return w;
}

/** Rura po punktach 3D (pręty kute, liny, pędy): r liczba albo funkcja t. */
export function rura(pts, r = 0.02, boki = 6, zam = false) {
  const V = pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), n = V.length, P = [], N = [], U = [], I = [];
  const t = new THREE.Vector3(), up = new THREE.Vector3(), bi = new THREE.Vector3(), q = new THREE.Vector3(); let s = 0;
  t.subVectors(V[1], V[0]).normalize(); up.set(0, 1, 0); if (Math.abs(t.y) > 0.9) up.set(1, 0, 0);
  for (let i = 0; i < n; i++) {
    t.subVectors(V[zam ? (i + 1) % n : Math.min(n - 1, i + 1)], V[zam ? (i - 1 + n) % n : Math.max(0, i - 1)]).normalize();
    bi.crossVectors(t, up).normalize(); up.crossVectors(bi, t).normalize(); if (i) s += V[i].distanceTo(V[i - 1]);
    const R = typeof r === 'function' ? r(i / (n - 1)) : r;
    for (let k = 0; k <= boki; k++) { const a = k / boki * Math.PI * 2; q.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a)); P.push(V[i].x + q.x * R, V[i].y + q.y * R, V[i].z + q.z * R); N.push(q.x, q.y, q.z); U.push(s, k / boki); }
  }
  for (let i = 0; i < (zam ? n : n - 1); i++) for (let k = 0; k < boki; k++) { const a = i * (boki + 1) + k, b = ((i + 1) % n) * (boki + 1) + k; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

/** Bryła z wielokąta [[x,y]...] (przeciwnie do zegara), grubość ku +z, z fazą. Otwory opcjonalne. */
export function plyta(pts, gr = 0.1, { faza = 0, otwory = [], z = 0, dzielFaze = 1 } = {}) {
  const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  for (const o of otwory) sh.holes.push(new THREE.Path(o.map((p) => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(1e-4, gr - faza), bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: dzielFaze, steps: 1, curveSegments: 1 });
  g.translate(0, 0, z); return g;
}

/** Bryła z wielokąta z gładkimi bokami (załamania > 35° ostre), środek grubości w z=0. */
export function wytlocz(pts, gr) {
  const n = pts.length, sh = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])))), a = sh.clone().translate(0, 0, gr / 2), b = sh.clone().translate(0, 0, gr / 2), P = [], N = [], U = [], I = []; let s = 0;
  const nr = pts.map((p, i) => { const q = pts[(i + 1) % n], x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l, l]; });
  for (let i = 0; i < n; i++) { const c = nr[i], d = (o) => { if (o[0] * c[0] + o[1] * c[1] < 0.82) return c; const x = o[0] + c[0], y = o[1] + c[1], l = Math.hypot(x, y); return [x / l, y / l]; }, A = d(nr[(i - 1 + n) % n]), B = d(nr[(i + 1) % n]), p = pts[i], q = pts[(i + 1) % n], k = P.length / 3; P.push(p[0], p[1], -gr / 2, q[0], q[1], -gr / 2, p[0], p[1], gr / 2, q[0], q[1], gr / 2); N.push(A[0], A[1], 0, B[0], B[1], 0, A[0], A[1], 0, B[0], B[1], 0); U.push(s, 0, s + c[2], 0, s, gr, s + c[2], gr); s += c[2]; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return sklej([[a, null], [b, mac(0, 0, 0, 0, Math.PI, 0, -1, 1, 1).multiply(mac(0, 0, 0))], [g, null]].map(([x, m], i) => (i === 1 ? [x, new THREE.Matrix4().makeScale(1, 1, -1)] : [x, m])));
}

/** Pudełko o rogu dolnym-tylnym: x,y,z minimalne, wymiary a,b,c. */
export function klocek(x, y, z, a, b, c) { const g = new THREE.BoxGeometry(a, b, c); g.translate(x + a / 2, y + b / 2, z + c / 2); return g; }

/** Gzyms: profil [[wysięg, wysokość]...] ciągnięty po łamanej w rzucie [[x,z]...]; naroża na ukos, widok od strony +z. */
export function gzyms(profil, rzut, { zam = false, zamknijKonce = true } = {}) {
  const n = rzut.length, P = [], I = [], pt = [];
  for (let i = 0; i < n; i++) {
    const p = rzut[i], A = zam || i ? rzut[(i - 1 + n) % n] : null, B = zam || i < n - 1 ? rzut[(i + 1) % n] : null; const d = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const a = A ? d(A, p) : d(p, B), b = B ? d(p, B) : a; let nx = -(a[1] + b[1]), nz = a[0] + b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const m = 1 / Math.max(0.3, nx * -a[1] + nz * a[0]); pt.push([p[0], p[1], nx * m, nz * m]);
  }
  // kierunek: w prawo (+x) daje wysięg ku +z
  for (let i = 0; i < (zam ? n : n - 1); i++) {
    const a = pt[i], b = pt[(i + 1) % n];
    for (let k = 0; k < profil.length - 1; k++) {
      const p = profil[k], q = profil[k + 1], o = P.length / 3;
      for (const [u, r] of [[a, p], [b, p], [a, q], [b, q]]) P.push(u[0] + u[2] * r[0], r[1], u[1] + u[3] * r[0]);
      I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
  }
  if (!zam && zamknijKonce) for (const [u, od] of [[pt[0], 1], [pt[n - 1], 0]]) { const o = P.length / 3; for (const r of profil) P.push(u[0] + u[2] * r[0], r[1], u[1] + u[3] * r[0]); for (let k = 1; k < profil.length - 1; k++) od ? I.push(o, o + k + 1 - 0, o + k) && 0 : I.push(o, o + k, o + k + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
  const c = g.attributes.position.count, uv = new Float32Array(c * 2), pp = g.attributes.position.array; for (let i = 0; i < c; i++) { uv[i * 2] = pp[i * 3] + pp[i * 3 + 2]; uv[i * 2 + 1] = pp[i * 3 + 1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** Klasyczny profil gzymsu: wysięg w, wysokość h. */
export const profilGzymsu = (w, h, n = 5) => {
  const p = [[0, 0], [w * 0.1, 0], [w * 0.1, h * 0.1]];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([w * (0.12 + 0.36 * (1 - Math.cos(a))), h * (0.12 + 0.3 * Math.sin(a))]); }
  p.push([w * 0.55, h * 0.45], [w * 0.55, h * 0.5], [w * 0.8, h * 0.5], [w * 0.8, h * 0.68]);
  for (let i = 0; i <= n; i++) { const t = i / n; p.push([w * (0.82 + 0.18 * (t - Math.sin(t * Math.PI * 2) * 0.12)), h * (0.7 + 0.2 * t)]); }
  p.push([w, h], [0, h]); return p;
};

/**
 * Zwój z całkowania krzywizny: oczka spirali leżą dokładnie w a i b.
 * rodzaj 'S', 'C' albo 'J' (prosty początek w a, oczko w b); obrA, obrB: obroty spirali; ostr: 1 = duże otwarte oczka, 3 = małe.
 * krokKat: co ile radianów punkt (mniej = gładsze oczko). Zwraca { p, sz } dla przeciagnij().
 */
export function zwoj(a, b, { rodzaj = 'S', obrA = 1.5, obrB = obrA, ostr = 0.6, lustro = false, cien = 0.42, brzuch = 0.12, krokKat = 0.3 } = {}) {
  // krzywizna rośnie ku oczku jak 1/(odległość), co daje spiralę logarytmiczną o równych zwojach
  const N = 640, e = 0.16 / ostr, sp = (u) => (u <= 0 ? 0 : u * u / (1 - u + e)); let cal = 0; for (let i = 0; i < 200; i++) cal += sp((i + 0.5) / 200) / 200;
  const A0 = obrA * Math.PI * 2 / (cal * 0.5), B0 = obrB * Math.PI * 2 / (cal * 0.5), zak = (t) => (rodzaj === 'J' ? B0 / 2 * sp(t) + brzuch * Math.PI * (1 - t) : rodzaj === 'S' ? A0 * sp(1 - 2 * t) - B0 * sp(2 * t - 1) : A0 * sp(1 - 2 * t) + B0 * sp(2 * t - 1) + brzuch * Math.PI * 2);
  const pts = [[0, 0, 0]]; let x = 0, y = 0, th = 0, dk = 0, ds = 0;
  for (let i = 0; i < N; i++) { const k = zak((i + 0.5) / N) / N; th += k; dk += Math.abs(k); ds += 1 / N; x += Math.cos(th) / N; y += Math.sin(th) / N; if (dk > krokKat || ds > 0.07 || i === N - 1) { pts.push([x, y, (i + 1) / N]); dk = ds = 0; } }
  const f = lustro ? -1 : 1, B = pts.at(-1), dx = B[0], dy = B[1] * f, ex = b[0] - a[0], ey = b[1] - a[1], s = Math.hypot(ex, ey) / (Math.hypot(dx, dy) || 1), rot = Math.atan2(ey, ex) - Math.atan2(dy, dx), c = Math.cos(rot) * s, q = Math.sin(rot) * s;
  return { p: pts.map((r) => [a[0] + r[0] * c - r[1] * f * q, a[1] + r[0] * q + r[1] * f * c]), sz: pts.map((r) => { const kr = rodzaj === 'J' ? r[2] : Math.abs(2 * r[2] - 1); return lerp(1, cien, Math.pow(kr, 1.5)); }) };
}
