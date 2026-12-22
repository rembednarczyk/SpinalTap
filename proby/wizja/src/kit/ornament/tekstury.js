// Tekstury sieci liczone w przeglądarce: wysokość, normalna, maska listew, pole odległości, identyfikator rozet.
import * as THREE from 'three';
import { gladko, klamra } from './baza.js';

const profilH = (d) => { // d: 0 oś, 1 krawędź listwy; ten sam rysunek co PROFILE.zebro
  if (d >= 1) return 0; const walek = d < 0.62 ? Math.sqrt(1 - (d / 0.62) ** 2) : 0, polka = d > 0.6 ? 0.4 * gladko(1, 0.9, d) * gladko(0.6, 0.7, d) : 0; return Math.max(walek * 0.95 + 0.05, polka);
};

/**
 * Pole sieci na siatce rozmiar × rozmiar·(h/w). Zwraca surowe tablice Float32: wys, maska, odl (metry od osi listwy, ujemne w listwie), roz.
 * szer: szerokość listwy w metrach; zasieg: do jakiej odległości liczyć pole.
 */
export function policzPole(s, { rozmiar = 1024, szer = s.modul * 0.085, zasieg = s.modul * 0.25, perelki = true, margines = 0 } = {}) {
  const w = s.w + 2 * margines, h = s.h + 2 * margines, W = rozmiar, H = Math.max(1, Math.round(rozmiar * h / w)), sk = W / w, zaw = !!s.kafel;
  const odl = new Float32Array(W * H).fill(zasieg), wys = new Float32Array(W * H), roz = new Float32Array(W * H), per = new Float32Array(W * H);
  for (const l of s.linie) {
    const p = l.zamk ? [...l.p, l.p[0]] : l.p, wl = szer * (l.w ?? 1) / 2, hl = l.h ?? 1; let s0 = 0; const R = wl + zasieg;
    for (let i = 0; i < p.length - 1; i++) {
      const ax = p[i][0] + w / 2, ay = p[i][1] + h / 2, bx = p[i + 1][0] + w / 2, by = p[i + 1][1] + h / 2, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, L = Math.sqrt(L2); if (!L) continue;
      const X0 = Math.floor((Math.min(ax, bx) - R) * sk), X1 = Math.ceil((Math.max(ax, bx) + R) * sk), Y0 = Math.floor((Math.min(ay, by) - R) * sk), Y1 = Math.ceil((Math.max(ay, by) + R) * sk);
      for (let y = Y0; y <= Y1; y++) { let yy = y; if (zaw) yy = ((y % H) + H) % H; else if (y < 0 || y >= H) continue; const py = (y + 0.5) / sk - ay;
        for (let x = X0; x <= X1; x++) { let xx = x; if (zaw) xx = ((x % W) + W) % W; else if (x < 0 || x >= W) continue; const px = (x + 0.5) / sk - ax;
          const t = klamra((px * dx + py * dy) / L2), ex = px - dx * t, ey = py - dy * t, d = Math.sqrt(ex * ex + ey * ey), k = yy * W + xx; if (d - wl < odl[k]) { odl[k] = d - wl; }
          if (d < wl) { let q = profilH(d / wl) * hl; if (perelki) { const sa = (s0 + t * L) / (wl * 1.05), f = sa - Math.floor(sa) - 0.5, dd = Math.hypot(f * 2.1, d / wl * 2.0); if (dd < 1) { q = Math.max(q * 0.8, 0.72 * hl + 0.32 * Math.sqrt(1 - dd * dd)); per[k] = 1; } else if (d / wl < 0.55) q *= 0.8; } if (q > wys[k]) wys[k] = q; } } }
      s0 += L;
    }
  }
  s.wezly.forEach((r, nr) => {
    const cx = r.x + w / 2, cy = r.y + h / 2, X0 = Math.floor((cx - r.r) * sk), X1 = Math.ceil((cx + r.r) * sk), Y0 = Math.floor((cy - r.r) * sk), Y1 = Math.ceil((cy + r.r) * sk), pl = r.typ === 1 ? 5 : 8;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { let xx = x, yy = y; if (zaw) { xx = ((x % W) + W) % W; yy = ((y % H) + H) % H; } else if (x < 0 || y < 0 || x >= W || y >= H) continue; const px = ((x + 0.5) / sk - cx) / r.r, py = ((y + 0.5) / sk - cy) / r.r, q = Math.hypot(px, py), a = Math.atan2(py, px); if (q > 1) continue; const k = yy * W + xx;
      let z; if (r.typ === 2) z = 0.7 + 0.6 * Math.sqrt(1 - q * q); else { const c = Math.abs(Math.cos(a * pl / 2)), br = 0.72 + 0.28 * Math.pow(c, 0.45); if (q > br) continue; z = 0.8 + (q < 0.24 ? 0.7 * Math.sqrt(1 - (q / 0.25) ** 2) : q < 0.58 ? 0.6 * Math.sin((q - 0.24) / 0.34 * Math.PI) * (0.4 + 0.6 * Math.abs(Math.sin(a * pl / 2))) : 0.55 * Math.sin(klamra((br - q) / (br - 0.58) * 0.85 + 0.1) * Math.PI * 0.7) * (0.4 + 0.6 * c)); }
      if (z > wys[k]) wys[k] = z; roz[k] = (1 + nr % 254) / 255; odl[k] = Math.min(odl[k], -szer * 0.3); }
  });
  return { W, H, wys, odl, roz, per, zasieg, szer, sk, w, h, zaw };
}

/**
 * Gotowe tekstury.
 * dane: RGBA8 { R wysokość 0..1, G maska listew (gładka krawędź), B pole odległości (0 oś listwy, 0.5 krawędź, 1 zasięg), A rozety (numer/255) }
 * normalna: RGB8, przestrzeń styczna OpenGL (Y w górę), sila: skala reliefu.
 */
export function teksturySieci(s, { rozmiar = 1024, szer, zasieg, perelki = true, sila = 1, wysM, margines = 0 } = {}) {
  const f = policzPole(s, { rozmiar, szer, zasieg, perelki, margines }), { W, H, wys, odl, roz } = f, A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), px = 1 / f.sk, hm = (wysM ?? f.szer * 0.55) * sila;
  const g = (x, y) => { if (f.zaw) { x = (x + W) % W; y = (y + H) % H; } else { x = Math.min(W - 1, Math.max(0, x)); y = Math.min(H - 1, Math.max(0, y)); } return wys[y * W + x]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, i = k * 4; A[i] = klamra(wys[k] / 1.5) * 255; A[i + 1] = klamra(0.5 - odl[k] / (px * 1.6)) * 255; A[i + 2] = (odl[k] < 0 ? klamra(0.5 + odl[k] / f.szer) : 0.5 + 0.5 * klamra(odl[k] / f.zasieg)) * 255; A[i + 3] = roz[k] * 255;
    const dx = (g(x + 1, y) - g(x - 1, y)) * hm / (2 * px), dy = (g(x, y + 1) - g(x, y - 1)) * hm / (2 * px), l = 1 / Math.hypot(dx, dy, 1); B[i] = (-dx * l * 0.5 + 0.5) * 255; B[i + 1] = (-dy * l * 0.5 + 0.5) * 255; B[i + 2] = (l * 0.5 + 0.5) * 255; B[i + 3] = 255;
  }
  const mk = (d) => { const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.wrapS = t.wrapT = f.zaw ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { dane: mk(A), normalna: mk(B), pole: f, szerokoscM: f.w, wysokoscM: f.h };
}
/** Pojedyncze kanały jako osobne tekstury w odcieniach szarości (np. do alphaMap, bumpMap). */
export function kanal(tex, ktory = 'wysokosc') {
  const c = { wysokosc: 0, maska: 1, odleglosc: 2, rozety: 3 }[ktory], d = tex.dane.image.data, W = tex.dane.image.width, H = tex.dane.image.height, o = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = d[i * 4 + c]; o[i * 4 + 3] = 255; } const t = tex.dane.clone(); t.image = { data: o, width: W, height: H }; t.needsUpdate = true; return t;
}
