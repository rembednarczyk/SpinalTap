// Rzeźba z pól odległości: prymitywy, gładkie łączenie i siatkowanie (surface nets). Do maszkaronów, postaci i kozła.
import * as THREE from 'three';

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const kula = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const elipsoida = (x, y, z, cx, cy, cz, a, b, c) => { const X = (x - cx) / a, Y = (y - cy) / b, Z = (z - cz) / c, k0 = Math.hypot(X, Y, Z), k1 = Math.hypot(X / a, Y / b, Z / c) || 1e-9; return k0 * (k0 - 1) / k1; };
export const pudlo = (x, y, z, cx, cy, cz, a, b, c, r = 0) => { const X = Math.abs(x - cx) - a + r, Y = Math.abs(y - cy) - b + r, Z = Math.abs(z - cz) - c + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; };
/** Stożkowa kapsuła od a (promień ra) do b (rb). */
export function kapsula(x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az; let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t; return Math.sqrt(ex * ex + ey * ey + ez * ez) - (ra + (rb - ra) * t);
}
/** Łańcuch kapsuł przez punkty [x,y,z,r]; punkty wygładzone krzywą Catmulla-Roma. */
export function lancuch(pts, dziel = 3) {
  const n = pts.length, o = [], C = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n - 1; i++) { const A = pts[Math.max(0, i - 1)], B = pts[i], D = pts[i + 1], E = pts[Math.min(n - 1, i + 2)]; for (let k = 0; k < dziel; k++) o.push([0, 1, 2, 3].map((q) => C(A[q], B[q], D[q], E[q], k / dziel))); } o.push(pts[n - 1]);
  return o;
}

/** Siatkowanie: f(x,y,z) < 0 wewnątrz. min,max: [x,y,z], h: bok komórki. Normalne z gradientu pola. */
export function siatkaSDF(f, min, max, h, { gladkieNormalne = true } = {}) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1, V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h); }
  const W = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  const R = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], K = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = R.map((r) => V[id(i + r[0], j + r[1], k + r[2])]); let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of K) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += R[a][0] + (R[b][0] - R[a][0]) * t; y += R[a][1] + (R[b][1] - R[a][1]) * t; z += R[a][2] + (R[b][2] - R[a][2]) * t; c++; }
    W[id(i, j, k)] = P.length / 3; P.push(min[0] + (i + x / c) * h, min[1] + (j + y / c) * h, min[2] + (k + z / c) * h);
  }
  const q4 = (a, b, c, d, o) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; o ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) q4(W[id(i, j - 1, k - 1)], W[id(i, j, k - 1)], W[id(i, j, k)], W[id(i, j - 1, k)], s);
    if (s !== V[id(i, j + 1, k)] < 0) q4(W[id(i - 1, j, k - 1)], W[id(i - 1, j, k)], W[id(i, j, k)], W[id(i, j, k - 1)], s);
    if (s !== V[id(i, j, k + 1)] < 0) q4(W[id(i - 1, j - 1, k)], W[id(i, j - 1, k)], W[id(i, j, k)], W[id(i - 1, j, k)], s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  if (gladkieNormalne) { const N = new Float32Array(P.length), e = h * 0.35; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); } else g.computeVertexNormals();
  const uv = new Float32Array(P.length / 3 * 2); for (let i = 0; i < P.length / 3; i++) { uv[i * 2] = P[i * 3]; uv[i * 2 + 1] = P[i * 3 + 1]; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Kontury zera pola 2D (marching squares) jako zamknięte łamane [[x,y]...], wnętrze po lewej. */
export function kontury(f, x0, y0, x1, y1, h) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, V = new Float32Array(nx * ny); let jest = false;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = f(x0 + i * h, y0 + j * h); V[j * nx + i] = v; if (v < 0) jest = true; } if (!jest) return [];
  const nast = new Map(), pkt = new Map();
  const kr = (i, j, o) => { const k = (j * nx + i) * 2 + o; if (!pkt.has(k)) { const a = V[j * nx + i], b = o ? V[(j + 1) * nx + i] : V[j * nx + i + 1], t = a / (a - b); pkt.set(k, o ? [x0 + i * h, y0 + (j + t) * h] : [x0 + (i + t) * h, y0 + j * h]); } return k; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = V[j * nx + i] < 0, b = V[j * nx + i + 1] < 0, c = V[(j + 1) * nx + i + 1] < 0, d = V[(j + 1) * nx + i] < 0, m = a | (b << 1) | (c << 2) | (d << 3); if (m === 0 || m === 15) continue;
    const D = () => kr(i, j, 0), P = () => kr(i + 1, j, 1), G = () => kr(i, j + 1, 0), L = () => kr(i, j, 1), s = (p, q) => nast.set(p, q);
    // wnętrze po lewej stronie kierunku
    switch (m) { case 1: s(D(), L()); break; case 2: s(P(), D()); break; case 3: s(P(), L()); break; case 4: s(G(), P()); break; case 5: s(D(), L()); s(G(), P()); break; case 6: s(G(), D()); break; case 7: s(G(), L()); break; case 8: s(L(), G()); break; case 9: s(D(), G()); break; case 10: s(P(), D()); s(L(), G()); break; case 11: s(P(), G()); break; case 12: s(L(), P()); break; case 13: s(D(), P()); break; case 14: s(L(), D()); break; }
  }
  const out = []; while (nast.size) { const st = nast.keys().next().value; let k = st; const l = []; while (nast.has(k)) { l.push(pkt.get(k)); const q = nast.get(k); nast.delete(k); k = q; if (k === st) break; } if (l.length > 3) out.push(l); }
  return out;
}
/** Rzadsza łamana: usuwa punkty leżące prawie na prostej. */
export function uprosc(p, tol) { const o = []; let a = p[0]; o.push(a); for (let i = 1; i < p.length - 1; i++) { let zle = false; const s = p.indexOf(a), b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; for (let k = s + 1; k <= i; k++) if (Math.abs((p[k][0] - a[0]) * dy - (p[k][1] - a[1]) * dx) / l > tol) { zle = true; break; } if (zle) { a = p[i]; o.push(a); } } o.push(p.at(-1)); return o; }
