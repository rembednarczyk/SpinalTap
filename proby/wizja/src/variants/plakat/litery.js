// Alfabet własny: szkielety liter i dwa sposoby ich wykonania, nożyczki (kanciaste, nierówne) i szeroki pędzel.
// Współrzędne litery: x 0..1 przez jej szerokość, y 0 góra .. 1 dół (jak na płótnie).
const L = (x, y, rx, ry, a, b, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const O = L(0.5, 0.5, 0.5, 0.5, -90, 270, 14), ogon = (x) => [[x - 0.05, 1], [x - 0.12, 1.12], [x + 0.08, 1.2]], kreska = [[0.42, -0.1], [0.68, -0.26]];
const A = [[[0, 1], [0.5, 0], [1, 1]], [[0.2, 0.68], [0.8, 0.68]]], E = [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.8, 0.5]]], C = [L(0.55, 0.5, 0.55, 0.5, -48, -312, 11)], N = [[[0, 1], [0, 0], [1, 1], [1, 0]]], S = [[...L(0.5, 0.26, 0.46, 0.26, -30, -270, 8), ...L(0.5, 0.74, 0.5, 0.26, -90, 150, 8)]], Z = [[[0, 0], [1, 0], [0, 1], [1, 1]]];
export const ZNAKI = {
  A: [0.82, A], Ą: [0.82, [...A, ogon(0.98)]], B: [0.68, [[[0, 0.5], [0, 0], [0.5, 0], ...L(0.5, 0.24, 0.42, 0.24, -90, 90, 5), [0, 0.48]], [[0, 0.48], [0.5, 0.48], ...L(0.5, 0.74, 0.5, 0.26, -90, 90, 5), [0, 1], [0, 0.48]]]], C: [0.74, C], Ć: [0.74, [...C, kreska]],
  D: [0.76, [[[0, 0], [0.4, 0], ...L(0.4, 0.5, 0.6, 0.5, -90, 90, 7), [0, 1], [0, 0]]]], E: [0.6, E], Ę: [0.6, [...E, ogon(0.9)]], F: [0.58, [[[1, 0], [0, 0], [0, 1]], [[0, 0.5], [0.8, 0.5]]]], G: [0.78, [[...L(0.5, 0.5, 0.5, 0.5, -45, -330, 11), [1, 0.56], [0.6, 0.56]]]], H: [0.76, [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]]],
  I: [0.1, [[[0.5, 0], [0.5, 1]]]], J: [0.5, [[[1, 0], ...L(0.45, 0.72, 0.55, 0.28, 0, 150, 6)]]], K: [0.74, [[[0, 0], [0, 1]], [[1, 0], [0.08, 0.56]], [[0.34, 0.4], [1, 1]]]], L: [0.56, [[[0, 0], [0, 1], [1, 1]]]], Ł: [0.6, [[[0.12, 0], [0.12, 1], [1, 1]], [[-0.18, 0.62], [0.62, 0.34]]]],
  M: [0.96, [[[0, 1], [0.08, 0], [0.5, 0.72], [0.92, 0], [1, 1]]]], N: [0.76, N], Ń: [0.76, [...N, kreska]], O: [0.82, [O]], Ó: [0.82, [O, kreska]], P: [0.66, [[[0, 1], [0, 0], [0.5, 0], ...L(0.5, 0.28, 0.5, 0.28, -90, 90, 6), [0, 0.56]]]], R: [0.7, [[[0, 1], [0, 0], [0.5, 0], ...L(0.5, 0.26, 0.48, 0.26, -90, 90, 6), [0, 0.52]], [[0.42, 0.52], [1, 1]]]],
  S: [0.66, S], Ś: [0.66, [...S, kreska]], T: [0.7, [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]]], U: [0.76, [[[0, 0], ...L(0.5, 0.66, 0.5, 0.34, 180, 0, 8), [1, 0]]]], W: [1.08, [[[0, 0], [0.26, 1], [0.5, 0.22], [0.74, 1], [1, 0]]]], Y: [0.74, [[[0, 0], [0.5, 0.52], [1, 0]], [[0.5, 0.52], [0.5, 1]]]], Z: [0.7, Z], Ź: [0.7, [...Z, kreska]], Ż: [0.7, [...Z, [[0.42, -0.17], [0.6, -0.17]]]],
  0: [0.7, [O]], 1: [0.36, [[[0, 0.24], [0.75, 0], [0.75, 1]]]], 2: [0.66, [[...L(0.5, 0.29, 0.48, 0.29, -160, 30, 7), [0, 1], [1, 1]]]], 6: [0.68, [[[0.86, 0.02], [0.3, 0.3], ...L(0.5, 0.69, 0.5, 0.31, 190, -170, 11)]]], 7: [0.64, [[[0, 0], [1, 0], [0.36, 1]]]], 5: [0.66, [[[0.95, 0], [0.12, 0], [0.06, 0.44], ...L(0.46, 0.7, 0.52, 0.3, -110, 150, 9)]]], 3: [0.62, [[...L(0.46, 0.26, 0.48, 0.26, -150, 80, 7), ...L(0.46, 0.75, 0.54, 0.25, -80, 150, 7)]]], 4: [0.72, [[[0.72, 1], [0.72, 0], [0, 0.68], [1, 0.68]]]], 8: [0.68, [L(0.5, 0.25, 0.42, 0.25, -90, 270, 11), L(0.5, 0.74, 0.5, 0.26, -90, 270, 11)]], 9: [0.68, [[...L(0.5, 0.31, 0.5, 0.31, 10, -350, 11), [0.2, 1]]]],
  '.': [0.05, [[[0.5, 0.94], [0.5, 1.0]]]], ',': [0.05, [[[0.5, 0.92], [0.2, 1.12]]]], '-': [0.4, [[[0, 0.55], [1, 0.55]]]], '!': [0.05, [[[0.5, 0], [0.5, 0.66]], [[0.5, 0.92], [0.5, 1]]]], '?': [0.6, [[...L(0.5, 0.26, 0.46, 0.26, -170, 80, 7), [0.5, 0.7]], [[0.5, 0.92], [0.5, 1]]]],
};
const rn = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

/** Szerokość napisu dla h = 1, przy grubości kreski g (ułamek wysokości). */
export const szerNapisu = (t, g = 0.22, odst = 0.12) => [...t].reduce((s, z) => s + (z === ' ' ? 0.42 : ZNAKI[z][0] * 0.86 + g + odst), -odst);

/**
 * Rysuje napis; (x, y) to lewy górny róg, h wysokość wersalika. styl: 'nozyczki' | 'pedzel'.
 * Kreski pionowe są grubsze od poziomych (kontrast), zakończenia ucięte krzywo.
 */
export function napis(c, t, x, y, h, { g = 0.22, kontrast = 0.62, odst = 0.12, styl = 'nozyczki', ziarno = 3, taniec = 0.03, szer = null, kolory = null } = {}) {
  const r = rn(ziarno * 7919 + 13), W = szerNapisu(t, g, odst), sx = szer ? szer / (W * h) : 1; c.save(); c.translate(x, y); c.scale(sx, 1); let px = 0, nr = 0;
  for (const z of t) {
    if (z === ' ') { px += 0.42 * h; continue; } if (!ZNAKI[z]) throw new Error('brak litery ' + z); const [w0, kr] = ZNAKI[z], w = w0 * 0.86 * h, G = g * h; if (kolory) c.fillStyle = kolory[nr % kolory.length]; nr++;
    c.save(); c.translate(px + (w + G) / 2, h / 2 + (r() - 0.5) * taniec * h); c.rotate((r() - 0.5) * taniec * 1.4); c.translate(-w / 2, -(h - G * kontrast) / 2);
    const P = (p) => [p[0] * w, p[1] * (h - G * kontrast)];
    for (const k of kr) { const p = k.map(P), gr = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = Math.abs(b[1] - a[1]) / d; return G * (kontrast + (1 - kontrast) * s) / 2; };
      for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, q = gr(a, b), e0 = i === 0 ? G * 0.24 * (0.6 + r() * 0.8) : q * 0.45, e1 = i === p.length - 2 ? G * 0.24 * (0.6 + r() * 0.8) : q * 0.45, j = () => (r() - 0.5) * G * 0.13;
        c.beginPath(); c.moveTo(a[0] - ux * e0 - uy * q + j(), a[1] - uy * e0 + ux * q + j()); c.lineTo(b[0] + ux * e1 - uy * q + j(), b[1] + uy * e1 + ux * q + j()); c.lineTo(b[0] + ux * e1 + uy * q + j(), b[1] + uy * e1 - ux * q + j()); c.lineTo(a[0] - ux * e0 + uy * q + j(), a[1] - uy * e0 - ux * q + j()); c.fill();
        if (i > 0) { const m = Math.min(q, gr(p[i - 1], a)); c.beginPath(); for (let s = 0; s < 8; s++) c.lineTo(a[0] + Math.cos(s * 0.785) * m, a[1] + Math.sin(s * 0.785) * m); c.fill(); } }
      if (styl === 'pedzel') { c.save(); c.globalCompositeOperation = 'destination-out'; c.restore(); } }
    c.restore(); px += w + G + odst * h;
  }
  c.restore(); return W * h * sx;
}
/** Napis wyśrodkowany w prostokącie, dopasowany do szerokości i wysokości. */
export function napisW(c, t, x, y, w, h, o = {}) { const W = szerNapisu(t, o.g, o.odst), k = Math.min(h, w / W), sz = o.rozciagnij ? w : Math.min(w, W * k); return napis(c, t, x + (w - sz) / 2, y + (h - (o.rozciagnij ? h : k)) / 2, o.rozciagnij ? h : k, { ...o, szer: sz }); }
