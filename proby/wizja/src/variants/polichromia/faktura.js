// Faktura malowidła: kafel bez szwu. R plamy (fbm), G włókno pędzla (pion), B siatka spękań (0 = rysa), A kreskowanie.
import { losuj } from '../../kit/geo.js';
export function faktura(THREE, n = 512) {
  const los = losuj(77), S = 64, siat = Array.from({ length: 6 }, () => Float32Array.from({ length: S * S }, () => los()));
  const szum = (k, x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), q = (u, v) => siat[k][((v % py + py) % py) * S + ((u % px + px) % px)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  const d = new Uint8Array(n * n * 4), W = 14, pkt = Array.from({ length: W * W }, () => [los(), los()]);
  const kr = new Float32Array(n * n); // kreskowanie: krótkie ukośne pociągnięcia
  for (let q = 0; q < n * 1.6; q++) { const x0 = los() * n, y0 = los() * n, l = n * (0.05 + los() * 0.09), g = 0.8 + los() * 1.5, k = 0.16 + (los() - 0.5) * 0.16, s = 0.5 + los() * 0.5; for (let i = 0; i < l; i++) { const t = i / l, r = g * Math.sin(Math.PI * Math.pow(t, 0.6)) + 0.2, cx = x0 + i * k, cy = y0 + i; for (let w = -3; w <= 3; w++) { const c = Math.max(0, 1 - Math.abs(w) / (r + 0.6)); if (c > 0) { const p = ((Math.round(cy) % n + n) % n) * n + ((Math.round(cx + w) % n + n) % n); kr[p] = Math.max(kr[p], c * s); } } } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = (y * n + x) * 4;
    let f = 0, a = 0.5; for (let o = 0; o < 5; o++) { const p = 4 << o; f += a * szum(o % 6, u * p + o * 0.37, v * p, Math.min(p, S), Math.min(p, S)); a *= 0.5; } f /= 0.97;
    const wl = 0.55 * szum(1, u * 64 + 1.6 * szum(2, u * 6, v * 6, 6, 6), v * 5, 64, 5) + 0.3 * szum(3, u * 32, v * 9, 32, 9) + 0.15 * szum(4, u * 64, v * 32, 64, 32);
    const wx = u * W + 0.35 * (szum(5, u * 20, v * 20, 20, 20) - 0.5), wy = v * W + 0.35 * (szum(2, u * 20, v * 20, 20, 20) - 0.5), ci = Math.floor(wx), cj = Math.floor(wy); let d1 = 9, d2 = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const k = pkt[((cj + q) % W + W) % W * W + ((ci + p) % W + W) % W], e = Math.hypot(ci + p + k[0] - wx, cj + q + k[1] - wy); if (e < d1) { d2 = d1; d1 = e; } else if (e < d2) d2 = e; }
    d[i] = f * 255; d[i + 1] = wl * 255; d[i + 2] = Math.min(1, (d2 - d1) * 3.2) * 255; d[i + 3] = kr[y * n + x] * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
