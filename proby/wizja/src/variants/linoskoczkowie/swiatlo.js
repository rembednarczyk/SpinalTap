// Objętość światła lamp: suma wszystkich żarówek w siatce 3D (L1), więc liczba lamp nie kosztuje nic w shaderze.
import * as THREE from 'three';

export function objetosc(plac, lampy, { min = [228, -3, 54], roz = [256, 35, 72], krok = 1 } = {}) {
  const [nx, ny, nz] = roz.map((r) => Math.round(r / krok)), H = new Float32Array(nx * nz).fill(-99);
  // mapa wysokości zabudowy: ściany zatrzymują światło
  for (const b of plac.budynki) { const x0 = Math.min(...b.obrys.map((p) => p[0])), x1 = Math.max(...b.obrys.map((p) => p[0])), z0 = Math.min(...b.obrys.map((p) => p[1])), z1 = Math.max(...b.obrys.map((p) => p[1]));
    for (let k = Math.max(0, Math.floor((z0 - min[2]) / krok)); k < Math.min(nz, (z1 - min[2]) / krok + 1); k++) for (let i = Math.max(0, Math.floor((x0 - min[0]) / krok)); i < Math.min(nx, (x1 - min[0]) / krok + 1); i++) { const x = min[0] + (i + 0.5) * krok, z = min[2] + (k + 0.5) * krok; let w = false; const p = b.obrys; for (let a = 0, c = p.length - 1; a < p.length; c = a++) if (p[a][1] > z !== p[c][1] > z && x < (p[c][0] - p[a][0]) * (z - p[a][1]) / (p[c][1] - p[a][1]) + p[a][0]) w = !w; if (w) H[k * nx + i] = Math.max(H[k * nx + i], b.okap + 0.6); } }
  const A = new Float32Array(nx * ny * nz * 4), K = new Float32Array(nx * ny * nz * 4);
  for (const l of lampy) {
    const [lx, ly, lz] = l.p, R = l.r ?? 13, I = l.i ?? 1, g = (v, a) => (v - min[a]) / krok - 0.5;
    const i0 = Math.max(0, Math.ceil(g(lx - R, 0))), i1 = Math.min(nx - 1, g(lx + R, 0)), j0 = Math.max(0, Math.ceil(g(ly - R, 1))), j1 = Math.min(ny - 1, g(ly + R, 1)), k0 = Math.max(0, Math.ceil(g(lz - R, 2))), k1 = Math.min(nz - 1, g(lz + R, 2));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const x = min[0] + (i + 0.5) * krok, z = min[2] + (k + 0.5) * krok, dx = lx - x, dz = lz - z, dh = Math.hypot(dx, dz); if (dh > R) continue;
      // najwyższa przeszkoda na drodze (bez pierwszego i ostatniego metra)
      const n = Math.floor(dh / krok), tk = []; for (let s = 1; s < n; s++) { const t = s / n, h = H[Math.min(nz - 1, Math.max(0, Math.floor((z + dz * t - min[2]) / krok))) * nx + Math.min(nx - 1, Math.max(0, Math.floor((x + dx * t - min[0]) / krok)))]; if (h > -50) tk.push([t, h]); }
      for (let j = j0; j <= j1; j++) {
        const y = min[1] + (j + 0.5) * krok, dy = ly - y, d = Math.hypot(dh, dy); if (d > R) continue; let zasl = false; for (const [t, h] of tk) if (y + dy * t < h) { zasl = true; break; } if (zasl) continue;
        const w = 1 - (d / R) ** 4, f = I * w * w / (d * d + 0.55), o = ((k * ny + j) * nx + i) * 4;
        if (l.k) { K[o] += l.k[0] * f; K[o + 1] += l.k[1] * f; K[o + 2] += l.k[2] * f; } else { A[o] += dx / d * f; A[o + 1] += dy / d * f; A[o + 2] += dz / d * f; A[o + 3] += f; }
      }
    }
  }
  const t3 = (F) => { const h = new Uint16Array(F.length); for (let i = 0; i < F.length; i++) h[i] = THREE.DataUtils.toHalfFloat(Math.min(6e4, F[i])); const t = new THREE.Data3DTexture(h, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { tSw: t3(A), tSwK: t3(K), min: new THREE.Vector3(...min), roz: new THREE.Vector3(nx * krok, ny * krok, nz * krok) };
}
