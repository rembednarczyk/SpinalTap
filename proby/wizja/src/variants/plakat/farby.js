// Pięć farb drukarskich na papierze. Scena nie liczy kolorów, tylko krycie farb (tusz, cynober, musztarda, butelka, błękit);
// kolor powstaje dopiero w druku (druk.js), gdzie płyty są lekko przesunięte i nakładają się na siebie jak w litografii.
import * as THREE from 'three';

export const PAPIER = '#efe5cf';
export const FARBY = { tusz: '#17130f', cynober: '#df3d1e', musztarda: '#e5b02a', butelka: '#1e4a3a', blekit: '#a9c4c9' };
export const PLYTY = Object.keys(FARBY);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
/** Mnożniki farb względem papieru, w przestrzeni sRGB (pełne krycie daje dokładnie kolor z palety). */
export const papierRGB = rgb(PAPIER);
export const mnozniki = PLYTY.map((k) => rgb(FARBY[k]).map((v, i) => v / papierRGB[i]));

// krycie: [tusz, cynober, musztarda, butelka, błękit]
export const K = {
  papier: [0, 0, 0, 0, 0], tusz: [1, 0, 0, 0, 0], cynober: [0, 1, 0, 0, 0], musztarda: [0, 0, 1, 0, 0], butelka: [0, 0, 0, 1, 0], blekit: [0, 0, 0, 0, 1],
  oliwka: [0, 0, 1, 0, 1], sliwka: [0.12, 1, 0, 0, 1], rdza: [0.3, 1, 0, 0, 0], jasnyMus: [0, 0, 0.45, 0, 0], roz: [0, 0.38, 0, 0, 0], bladyBl: [0, 0, 0, 0, 0.45], szary: [0.22, 0, 0, 0, 0.35], noc: [0.55, 0, 0, 1, 0], pomarancz: [0, 0.5, 1, 0, 0], grafit: [0.7, 0, 0, 0, 1],
};

export function teksturaSzumu(n = 256) {
  // R: ziarno kamienia (rozkład równomierny), G: miękki szum, B: biały szum, A: włókna papieru
  let s = 7; const los = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const N = n * n, bialy = Float32Array.from({ length: N }, los), w = (x, y) => ((y + n * 4) % n) * n + ((x + n * 4) % n);
  const rozmyj = (a, rx, ry) => { const b = new Float32Array(N); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let q = 0, c = 0; for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { q += a[w(x + i, y + j)]; c++; } b[y * n + x] = q / c; } return b; };
  const wyr = (a) => { const o = Array.from(a.keys()).sort((p, q) => a[p] - a[q]), b = new Float32Array(N); o.forEach((i, k) => { b[i] = k / (N - 1); }); return b; };
  const drobne = rozmyj(bialy, 1, 1), grube = rozmyj(Float32Array.from({ length: N }, los), 3, 3); const ziarno = wyr(drobne.map((v, i) => v * 1.0 + bialy[i] * 0.22 + grube[i] * 0.9));
  const mi = new Float32Array(N); for (const [f, a] of [[4, 0.5], [8, 0.3], [16, 0.2]]) { const g = Array.from({ length: f * f }, los), sm = (t) => t * t * (3 - 2 * t); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), a0 = sm(u - i), b0 = sm(v - j), G = (p, q) => g[(q % f) * f + (p % f)]; mi[y * n + x] += a * ((G(i, j) * (1 - a0) + G(i + 1, j) * a0) * (1 - b0) + (G(i, j + 1) * (1 - a0) + G(i + 1, j + 1) * a0) * b0); } }
  const wl = wyr(rozmyj(Float32Array.from({ length: N }, los), 5, 0).map((v, i) => v + rozmyj1(bialy, i, n))); function rozmyj1(a, i, m) { let q = 0; for (let j = -4; j <= 4; j++) q += a[(i + j * m + N * 2) % N]; return q / 9; }
  const mw = wyr(mi), d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { d[i * 4] = ziarno[i] * 255; d[i * 4 + 1] = (mi[i] * 0.4 + mw[i] * 0.6) * 255; d[i * 4 + 2] = bialy[i] * 255; d[i * 4 + 3] = wl[i] * 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
