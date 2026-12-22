// Części wspólne megabudowli: kafel sieci na daleko, okna w skupiskach, drzewa, ptaki, liny z wagonikami, patroni.
import * as THREE from 'three';
import { los, lerp, mac, macOsie, rura, szum, klocek, przeciagnij, PROFILE, sklej, klamra } from '../ornament/baza.js';
import { okrag, serce, gwiazdaL, lukL } from '../ornament/siec.js';
import { smin, smax, kapsula, elipsoida, kula, pudlo, siatkaSDF } from '../ornament/sdf.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const T = Math.PI * 2, K = new Map(); const pam = (k, f) => { if (!K.has(k)) K.set(k, f()); return K.get(k); };
export const JAKOSC = {
  high: { nazwa: 'high', luki: 20, okno: 1, siec: 1, drzewa: 1, tol: 0.012, detal: 2 },
  phone: { nazwa: 'phone', luki: 10, okno: 0.42, siec: 0.6, drzewa: 0.35, tol: 0.05, detal: 1 },
  dal: { nazwa: 'dal', luki: 8, okno: 0.2, siec: 0.4, drzewa: 0, tol: 0.08, detal: 0 },
};
export const jak = (j) => (typeof j === 'object' ? j : JAKOSC[j] || JAKOSC.high);

/** Lekki motyw pasa: koło z gwiazdą, serce w górę, serce w dół... Zwraca linie o wysokości h na długości L (start x0). */
export function pasMotywow(L, h, j, x0 = -L / 2) {
  const n = Math.max(1, Math.round(L / h)), k = L / n, o = [], s = j.detal > 1 ? 14 : 8, R = Math.min(h, k) * 0.42;
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * k; if (i % 2 === 0) { o.push(okrag(x, 0, R, s)); if (j.detal) o.push({ ...gwiazdaL(x, 0, R * 0.86, R * 0.46, 8), w: 0.7 }); } else { o.push(serce(x, -h * 0.42, h * 0.84, h * 0.78, Math.PI / 2, s + 2)); if (j.detal > 1) o.push({ ...okrag(x, h * 0.06, R * 0.28, 8), w: 0.7 }); } o.push({ p: [[x + k / 2, -h / 2], [x + k / 2, h / 2]], w: 0.8 }); }
  return o;
}

export const drzewo = (hi = true) => pam('drz' + hi, () => { const a = new THREE.IcosahedronGeometry(0.5, hi ? 1 : 0), p = a.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.8 + 0.4 * szum(p.getX(i) * 5 + 9, p.getY(i) * 5 + 9, p.getZ(i) * 5 + 9); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 1.15 + 0.75, p.getZ(i) * f); } a.computeVertexNormals(); return sklej([[a, null], [new THREE.CylinderGeometry(0.05, 0.08, 0.5, 4), mac(0, 0.2, 0)]]); });
/** Kamieniczka z dachem dwuspadowym (szczytem do ulicy), 1 × 1 × 1 plus dach; dwie geometrie: mur i dach. */
export const domek = (hi = true) => pam('dom' + hi, () => { const s = new THREE.Shape((hi ? [[-0.5, 0], [0.5, 0], [0.5, 0.78], [0.36, 0.82], [0.3, 0.95], [0.1, 1.0], [0.06, 1.12], [-0.06, 1.12], [-0.1, 1.0], [-0.3, 0.95], [-0.36, 0.82], [-0.5, 0.78]] : [[-0.5, 0], [0.5, 0], [0.5, 0.78], [0, 1.12], [-0.5, 0.78]]).map((q) => new THREE.Vector2(...q))), m = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); m.translate(0, 0, 0.42); const g = klocek(-0.5, 0, -0.5, 1, 0.78, 0.94), d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute([-0.54, 0.76, -0.5, -0.54, 0.76, 0.42, 0, 1.06, 0.42, -0.54, 0.76, -0.5, 0, 1.06, 0.42, 0, 1.06, -0.5, 0.54, 0.76, -0.5, 0, 1.06, -0.5, 0, 1.06, 0.42, 0.54, 0.76, -0.5, 0, 1.06, 0.42, 0.54, 0.76, 0.42], 3)); d.computeVertexNormals(); d.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2)); return { mur: sklej([[m, null], [g, null]]), dach: d }; });
export const wagonik = () => pam('wag', () => sklej([[new THREE.BoxGeometry(1, 0.36, 0.34), mac(0, -0.62, 0)], [new THREE.BoxGeometry(0.86, 0.1, 0.3), mac(0, -0.4, 0)], [new THREE.BoxGeometry(0.05, 0.4, 0.05), mac(-0.2, -0.2, 0)], [new THREE.BoxGeometry(0.05, 0.4, 0.05), mac(0.2, -0.2, 0)], [new THREE.BoxGeometry(0.6, 0.06, 0.06), mac(0, 0, 0)]]));
export const wagonikOkna = () => pam('wagO', () => sklej([[new THREE.BoxGeometry(0.94, 0.15, 0.36), mac(0, -0.56, 0)]]));

/** Krzywa zwisu między a i b, zwis w metrach. */
export const zwis = (a, b, f = 20, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return V(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - 4 * f * t * (1 - t), lerp(a.z, b.z, t)); });
const naTorze = (p, t, o, k) => { const f = klamra(t, 0, 0.99999) * (p.length - 1), i = Math.floor(f); o.lerpVectors(p[i], p[i + 1], f - i); k.subVectors(p[i + 1], p[i]).normalize(); };

/** Zbiera okna i dzieli je na ciemne i świecące w skupiskach (szum), bez szachownicy. */
export class Okna {
  constructor(j, ziarno, prog = 0.6) { this.j = j; this.rnd = los(ziarno + 77); this.c = []; this.s = []; this.p = prog; this.z = ziarno * 3.1; this.ac = []; this.as = []; }
  dodaj(m, udzial = 1) { if (this.rnd() > this.j.okno * udzial + (1 - udzial) * 0) return; const e = m.elements, q = szum(e[12] / 26 + this.z, e[13] / 17, e[14] / 26) * 0.7 + szum(e[12] / 7, e[13] / 5 + this.z, e[14] / 7) * 0.3, r = this.rnd(); if (q + r * 0.12 > this.p + 0.1) { this.s.push(m); this.as.push(r); } else { this.c.push(m); this.ac.push(r); } }
  gotowe(z) {
    const g = this.j.detal > 1 ? pam('okno3', () => { const b = klocek(-0.5, 0, -0.3, 1, 1, 0.5), n = b.toNonIndexed(); return bezTylu(n); }) : pam('okno2', () => { const p = new THREE.PlaneGeometry(1, 1); p.translate(0, 0.5, 0.12); return p; });
    z.egz('okna', g, this.c, { aLos: new Float32Array(this.ac) }); z.egz('swiatla', g, this.s, { aLos: new Float32Array(this.as) }, 'oknaSwiecace');
  }
}
function bezTylu(g) { const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array, P = [], N = [], U = []; for (let i = 0; i < p.length / 9; i++) { const nz = n[i * 9 + 2], ny = n[i * 9 + 1]; if (nz < -0.5 || ny < -0.5) continue; for (let k = 0; k < 9; k++) { P.push(p[i * 9 + k]); N.push(n[i * 9 + k]); } for (let k = 0; k < 6; k++) U.push(u[i * 6 + k]); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return o; }

/** Ruch: wagoniki po linach i klucze ptaków. tory: [{ p: Vector3[], ile, skala, szybkosc }] */
export class Ruch {
  constructor(ziarno = 1) { this.tory = []; this.stada = []; this.rnd = los(ziarno + 5); }
  tor(p, ile = 2, skala = 14, szybkosc = 0.01) { this.tory.push({ p, ile, skala, szybkosc, f: this.rnd() }); return this; }
  stado(srodek, r = 120, ile = 24, skala = 5) { this.stada.push({ c: srodek, r, ile, skala, f: this.rnd() * 9 }); return this; }
  wstaw(z) {
    const n = this.tory.reduce((a, t) => a + t.ile, 0), b = this.stada.reduce((a, t) => a + t.ile, 0), I = (k) => Array.from({ length: k }, () => mac());
    if (n) { z.egz('pojazdy', wagonik(), I(n)); z.egz('swiatla', wagonikOkna(), I(n), {}, 'pojazdyOkna'); }
    if (b) z.egz('ptaki', pam('ptak', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, -1, 0.34, -0.12, 0, 0, -0.2, 0, 0, 0.22, 0, 0, -0.2, 1, 0.34, -0.12], 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); return g; }), I(b));
  }
  krok(cz, t) {
    const o = V(), k = V(), x = V(), y = V(0, 1, 0), z = V(), m = new THREE.Matrix4(); let i = 0;
    if (cz.pojazdy) { for (const q of this.tory) for (let n = 0; n < q.ile; n++) { let f = (q.f + n / q.ile + t * q.szybkosc) % 2; if (f < 0) f += 2; if (f > 1) f = 2 - f; naTorze(q.p, 0.03 + 0.94 * f, o, k); x.copy(k); x.y *= 0.6; x.normalize(); z.crossVectors(x, y).normalize(); const up = V().crossVectors(z, x); m.makeBasis(x, up, z); m.scale(k.setScalar(q.skala)); m.setPosition(o); cz.pojazdy.setMatrixAt(i, m); cz.pojazdyOkna.setMatrixAt(i, m); i++; } cz.pojazdy.instanceMatrix.needsUpdate = cz.pojazdyOkna.instanceMatrix.needsUpdate = true; }
    if (cz.ptaki) { i = 0; for (const s of this.stada) for (let n = 0; n < s.ile; n++) { const h1 = szum(n * 7.3, s.f), h2 = szum(n * 3.1, s.f + 5), h3 = szum(n * 1.7, s.f + 9), a = s.f + t * 0.09 + h1 * 1.5, r = s.r * (0.8 + 0.4 * h2), w = Math.sin(t * (5 + h2 * 3) + n); o.set(s.c.x + Math.cos(a) * r, s.c.y + (h3 - 0.5) * s.r * 0.5 + Math.sin(a * 2) * s.r * 0.08, s.c.z + Math.sin(a) * r * 0.6); z.set(-Math.sin(a), 0.05, Math.cos(a)).normalize(); x.crossVectors(y, z).normalize(); m.makeBasis(x.multiplyScalar(s.skala * (0.75 + 0.25 * Math.abs(w))), V(0, s.skala * (0.25 + w * 0.6), 0), z.multiplyScalar(s.skala)); m.setPosition(o); cz.ptaki.setMatrixAt(i++, m); } cz.ptaki.instanceMatrix.needsUpdate = true; cz.ptaki.frustumCulled = false; }
    if (cz.pojazdy) cz.pojazdy.frustumCulled = cz.pojazdyOkna.frustumCulled = false;
  }
}

/** Patron: rzeźbiona postać o wysokości 1 w fałdzistej szacie, twarz bez rysów. Rodzaje w PATRONI. Własne postacie, żaden święty. */
export const PATRONI = ['chirurzka', 'kurier', 'piekarka', 'trolejbusiarka', 'winiarz', 'linoskoczek'];
export function patron(rodzaj = 'chirurzka', h = 0.02) {
  return pam('pat' + rodzaj + h, () => {
    const R = { chirurzka: { l: [[0.15, 0.76, 0.05], [0.235, 0.7, 0.13], [0.21, 0.89, 0.16]], p: [[-0.15, 0.76, 0.05], [-0.2, 0.62, 0.1], [-0.06, 0.6, 0.18]] }, kurier: { l: [[0.15, 0.76, 0.05], [0.2, 0.6, 0.09], [0.1, 0.56, 0.17]], p: [[-0.15, 0.76, 0.05], [-0.2, 0.6, 0.09], [-0.1, 0.56, 0.17]] }, piekarka: { l: [[0.15, 0.76, 0.05], [0.22, 0.63, 0.09], [0.13, 0.64, 0.19]], p: [[-0.15, 0.76, 0.05], [-0.22, 0.63, 0.09], [-0.13, 0.64, 0.19]] }, trolejbusiarka: { l: [[0.15, 0.76, 0.05], [0.25, 0.66, 0.08], [0.25, 0.8, 0.14]], p: [[-0.15, 0.76, 0.05], [-0.2, 0.6, 0.08], [-0.09, 0.63, 0.17]] }, winiarz: { l: [[0.15, 0.76, 0.05], [0.21, 0.62, 0.08], [0.1, 0.66, 0.18]], p: [[-0.15, 0.76, 0.05], [-0.26, 0.78, 0.08], [-0.24, 0.94, 0.12]] }, linoskoczek: { l: [[0.14, 0.76, 0.03], [0.21, 0.62, 0.09], [0.16, 0.6, 0.2]], p: [[-0.14, 0.76, 0.03], [-0.21, 0.63, 0.09], [-0.16, 0.52, 0.2]] } }[rodzaj] || {};
    const f = (x, y, z) => {
      const a = Math.atan2(x, z + 0.05), t = klamra(y / 0.78), fal = 0.011 * Math.sin(a * 9 + y * 5) + 0.007 * Math.sin(a * 17 - y * 9), rx = lerp(0.215, 0.135, Math.pow(t, 0.65)) + (y > 0.66 ? 0.03 * Math.sin((y - 0.66) / 0.14 * Math.PI) : 0), rz = rx * 0.62;
      let d = (Math.hypot(x / rx, z / rz) - 1) * rz * 0.8 - fal * (1 - t * 0.7); d = smax(d, y - 0.8, 0.09); d = smax(d, (rodzaj === 'linoskoczek' ? 0.44 : 0.27) + 0.05 * Math.sin(x * 14) - y, 0.02);
      for (const l of [-1, 1]) { d = smin(d, kapsula(x, y, z, l * 0.07, 0.42, 0.0, l * 0.085, 0.07, 0.01 + l * 0.03, 0.068, 0.047), 0.02); d = Math.min(d, pudlo(x, y, z, l * 0.09, 0.035, 0.05 + l * 0.03, 0.045, 0.038, 0.095, 0.03)); }
      if (y < 0.52) d = Math.min(d, Math.max(Math.abs(x) - 0.1 + 0.02 * (0.5 - y), Math.abs(z - rz * 0.95) - 0.012, 0.2 - y)); // fartuch
      d = smin(d, kapsula(x, y, z, 0, 0.78, 0, 0, 0.86, 0.01, 0.045), 0.04); d = smin(d, elipsoida(x, y, z, 0, 0.9, 0.02, 0.058, 0.077, 0.066), 0.015); // głowa
      // nakrycie głowy mówi, kim jest postać
      const wal = (cy, r, hh) => Math.max(Math.hypot(x, z - 0.01) - r, Math.abs(y - cy) - hh);
      if (rodzaj === 'chirurzka') { d = smin(d, elipsoida(x, y, z, 0, 0.94, 0.0, 0.068, 0.055, 0.072), 0.01); d = Math.min(d, Math.max(Math.hypot(x, y - 0.955) - 0.034, Math.abs(z - 0.085) - 0.012)); }
      else if (rodzaj === 'kurier') { d = Math.min(d, elipsoida(x, y, z, 0, 0.915, 0.01, 0.083, 0.088, 0.09)); d = Math.max(d, -pudlo(x, y, z, 0, 0.9, 0.12, 0.055, 0.014, 0.06, 0.005)); }
      else if (rodzaj === 'piekarka') { d = Math.min(d, wal(0.955, 0.062, 0.03)); d = smin(d, elipsoida(x, y, z, 0, 1.01, 0.01, 0.1, 0.05, 0.095), 0.02); }
      else if (rodzaj === 'trolejbusiarka') { d = Math.min(d, elipsoida(x, y, z, 0, 0.965, 0.005, 0.085, 0.03, 0.085), pudlo(x, y, z, 0, 0.945, 0.085, 0.06, 0.008, 0.045, 0.006)); }
      else if (rodzaj === 'winiarz') { d = Math.min(d, wal(0.948, 0.155, 0.017), elipsoida(x, y, z, 0, 0.96, 0.01, 0.07, 0.055, 0.07)); }
      else { d = Math.min(d, wal(0.95, 0.1, 0.017), wal(1.0, 0.062, 0.05)); }
      for (const [r, rd] of [[R.l, 0.05], [R.p, 0.05]]) { d = smin(d, kapsula(x, y, z, ...r[0], ...r[1], 0.058, rd), 0.035); d = smin(d, kapsula(x, y, z, ...r[1], ...r[2], 0.05, 0.03), 0.025); d = smin(d, kapsula(x, y, z, r[1][0], r[1][1], r[1][2], r[1][0] * 0.95, r[1][1] - 0.07, r[1][2] + 0.01, 0.04, 0.012), 0.04); d = smin(d, kula(x, y, z, ...r[2], 0.034), 0.01); }
      if (rodzaj === 'chirurzka') { const [hx, hy, hz] = R.l[2]; for (let i = 0; i < 5; i++) { const q = (i - 2) * 0.3; d = Math.min(d, kapsula(x, y, z, hx + q * 0.05, hy + 0.02, hz, hx + Math.sin(q) * 0.16, hy + (i === 0 ? 0.09 : 0.17 + 0.03 * Math.cos(q * 2)), hz + 0.01, 0.021, 0.019)); } }
      if (rodzaj === 'kurier') { d = Math.min(d, pudlo(x, y, z, 0, 0.55, 0.2, 0.11, 0.09, 0.06, 0.012)); d = Math.min(d, kapsula(x, y, z, 0.07, 0.93, -0.03, 0.13, 1.16, -0.05, 0.02, 0.019), kula(x, y, z, 0.13, 1.17, -0.05, 0.03)); }
      if (rodzaj === 'piekarka') { const q = Math.hypot(x, y - 0.64), zz = z - 0.21; d = Math.min(d, Math.max(q - 0.125, Math.abs(zz) - 0.022 - 0.012 * Math.cos(q * 60))); }
      if (rodzaj === 'trolejbusiarka') d = Math.min(d, kapsula(x, y, z, 0.25, 0.0, 0.15, 0.25, 1.04, 0.14, 0.02), kapsula(x, y, z, 0.25, 1.02, 0.14, 0.17, 1.17, 0.14, 0.02), kapsula(x, y, z, 0.25, 1.02, 0.14, 0.33, 1.17, 0.14, 0.02));
      if (rodzaj === 'winiarz') for (let i = 0; i < 14; i++) d = smin(d, kula(x, y, z, -0.24 + 0.034 * Math.cos(i * 2.4) * (1 - i / 17), 0.9 - i * 0.015, 0.14 + 0.034 * Math.sin(i * 2.4), 0.022), 0.004);
      if (rodzaj === 'linoskoczek') d = Math.min(d, kapsula(x, y, z, -0.6, 0.27, 0.19, 0, 0.56, 0.21, 0.02, 0.02), kapsula(x, y, z, 0, 0.56, 0.21, 0.6, 0.74, 0.19, 0.02, 0.02), kula(x, y, z, -0.6, 0.27, 0.19, 0.035), kula(x, y, z, 0.6, 0.74, 0.19, 0.035));
      return d;
    };
    const s = rodzaj === 'linoskoczek' ? 0.68 : 0.42; return siatkaSDF(f, [-s, -0.03, -0.24], [s, 1.24, 0.32], h);
  });
}
/** Obraca grupę tak, by jej lico (+z) patrzyło z punktu (x,z) na cel (cx,cz); współrzędne three.js. */
export function postaw(group, x, z, cx, cz, y = 0) { group.position.set(x, y, z); group.rotation.set(0, Math.atan2(cx - x, cz - z), 0); return group; }
