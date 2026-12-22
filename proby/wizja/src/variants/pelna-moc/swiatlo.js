// Objętość barwnego światła: suma wszystkich lamp, neonów, lampionów i witryn w siatce 3D. Liczba źródeł nie kosztuje nic w shaderze.
import * as THREE from 'three';
export function objetosc(plac, lampy, { min = [226, -3, 52], roz = [262, 36, 76], krok = 1 } = {}) {
  const [nx, ny, nz] = roz.map((r) => Math.round(r / krok)), H = new Float32Array(nx * nz).fill(-99);
  for (const b of plac.budynki) { const xs = b.obrys.map((p) => p[0]), zs = b.obrys.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), p = b.obrys;
    for (let k = Math.max(0, Math.floor((z0 - min[2]) / krok)); k < Math.min(nz, (z1 - min[2]) / krok + 1); k++) for (let i = Math.max(0, Math.floor((x0 - min[0]) / krok)); i < Math.min(nx, (x1 - min[0]) / krok + 1); i++) { const x = min[0] + (i + 0.5) * krok, z = min[2] + (k + 0.5) * krok; let w = false; for (let a = 0, c = p.length - 1; a < p.length; c = a++) if (p[a][1] > z !== p[c][1] > z && x < (p[c][0] - p[a][0]) * (z - p[a][1]) / (p[c][1] - p[a][1]) + p[a][0]) w = !w; if (w) H[k * nx + i] = Math.max(H[k * nx + i], b.okap + 0.6); } }
  const C = new Float32Array(nx * ny * nz * 4), D = new Float32Array(nx * ny * nz * 4);
  for (const l of lampy) {
    const [lx, ly, lz] = l.p, R = l.r ?? 8, I = l.i ?? 1, g = (v, a) => (v - min[a]) / krok - 0.5, [cr, cg, cb] = l.k, N = l.n;
    const i0 = Math.max(0, Math.ceil(g(lx - R, 0))), i1 = Math.min(nx - 1, g(lx + R, 0)), j0 = Math.max(0, Math.ceil(g(ly - R, 1))), j1 = Math.min(ny - 1, g(ly + R, 1)), k0 = Math.max(0, Math.ceil(g(lz - R, 2))), k1 = Math.min(nz - 1, g(lz + R, 2));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const x = min[0] + (i + 0.5) * krok, z = min[2] + (k + 0.5) * krok, dx = lx - x, dz = lz - z, dh = Math.hypot(dx, dz); if (dh > R) continue;
      let tk = null; if (R > 5) { const n = Math.floor(dh / krok); for (let s = 1; s < n; s++) { const t = s / n, h = H[Math.min(nz - 1, Math.max(0, Math.floor((z + dz * t - min[2]) / krok))) * nx + Math.min(nx - 1, Math.max(0, Math.floor((x + dx * t - min[0]) / krok)))]; if (h > -50) (tk ??= []).push(t, h); } }
      for (let j = j0; j <= j1; j++) {
        const y = min[1] + (j + 0.5) * krok, dy = ly - y, d = Math.hypot(dh, dy); if (d > R) continue;
        if (tk) { let z1 = false; for (let q = 0; q < tk.length; q += 2) if (y + dy * tk[q] < tk[q + 1]) { z1 = true; break; } if (z1) continue; }
        let f = 1 - (d / R) ** 3; f = I * f * f / (d * d * 0.55 + 0.6); if (N) f *= Math.max(0.12, 0.5 - 0.5 * (N[0] * dx + N[1] * dy + N[2] * dz) / (d + 0.3)); const o = ((k * ny + j) * nx + i) * 4, e = f / (d + 0.25);
        C[o] += cr * f; C[o + 1] += cg * f; C[o + 2] += cb * f; C[o + 3] += f; D[o] += dx * e; D[o + 1] += dy * e; D[o + 2] += dz * e; D[o + 3] += f;
      }
    }
  }
  const t3 = (F) => { const h = new Uint16Array(F.length); for (let i = 0; i < F.length; i++) h[i] = THREE.DataUtils.toHalfFloat(Math.max(-6e4, Math.min(6e4, F[i]))); const t = new THREE.Data3DTexture(h, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { tLC: t3(C), tLD: t3(D), min: new THREE.Vector3(...min), roz: new THREE.Vector3(nx * krok, ny * krok, nz * krok) };
}
