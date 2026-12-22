// Warsztat malarski: dwa płótna naraz. Kolor (sRGB) i maska: R złoto płatkowe, G świecenie, B świeżość (1 = nie niszczeje).
import { losuj } from '../../kit/geo.js';
export class Plotno {
  constructor(w, h, { maska = 0.5, ziarno = 1, kolor = null, m = null } = {}) {
    const n = (a, b) => { const c = document.createElement('canvas'); c.width = Math.round(a); c.height = Math.round(b); return c; };
    this.k = kolor ?? n(w, h); this.m = m ?? n(w * maska, h * maska); this.W = w; this.H = h;
    this.c = this.k.getContext('2d', { willReadFrequently: false }); this.z = this.m.getContext('2d'); this.z.scale(maska, maska); this.z.fillStyle = '#000'; if (!m) this.z.fillRect(0, 0, w, h);
    this.los = losuj(ziarno); for (const x of [this.c, this.z]) { x.lineCap = 'round'; x.lineJoin = 'round'; }
  }
  oba(f) { f(this.c, 0); f(this.z, 1); return this; }
  zap() { this.c.save(); this.z.save(); return this; }
  odd() { this.c.restore(); this.z.restore(); return this; }
  w(x, y, s = 1, kat = 0, sy = s) { return this.oba((c) => { c.translate(x, y); if (kat) c.rotate(kat); c.scale(s, sy); }); }
  /** Rysuj w zapisanym układzie: P.w układzie x,y,skala,kąt. */
  uk(x, y, s, kat, f, sy = s) { this.zap().w(x, y, s, kat, sy); f(this); return this.odd(); }
  maska({ zl = 0, sw = 0, nowe = 0 } = {}) { return `rgb(${zl * 255 | 0},${sw * 255 | 0},${nowe * 255 | 0})`; }
  sciezka(c, p, zamk = true) { if (typeof p === 'function') { c.beginPath(); p(c); return; } c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (zamk) c.closePath(); }
  pole(p, kolor, o = {}) { const a = o.a ?? 1; return this.oba((c, z) => { this.sciezka(c, p); c.globalAlpha = a; c.fillStyle = z ? this.maska(o) : kolor; c.fill(o.zasada ?? 'nonzero'); c.globalAlpha = 1; }); }
  prost(x, y, w, h, kolor, o) { return this.pole([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], kolor, o); }
  kolo(x, y, r, kolor, o, ry = r) { return this.pole((c) => c.ellipse(x, y, r, ry, 0, 0, 7), kolor, o); }
  przytnij(p, f) { this.zap().oba((c) => { this.sciezka(c, p); c.clip(); }); f(this); return this.odd(); }
  /** Obrys stałej grubości (ścieżka albo punkty). */
  obrys(p, g, kolor, o = {}) { return this.oba((c, z) => { this.sciezka(c, p, o.zamk ?? true); c.globalAlpha = o.a ?? 1; c.lineWidth = g; c.strokeStyle = z ? this.maska(o) : kolor; if (o.kreska) c.setLineDash(o.kreska); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }); }
  /** Pociągnięcie pędzla: splajn przez punkty, szerokość rośnie i gaśnie. ksz: [początek, środek, koniec] ułamki szerokości. */
  kreska(p, g, kolor, o = {}) {
    const q = o.lamana ? p : splajn(p, o.n ?? 8, o.zamk), n = q.length, L = [], R = [], [a, b, d] = o.ksz ?? [0.25, 1, 0.12], dr = (o.drz ?? 0.1) * g;
    for (let i = 0; i < n; i++) { const e = q[Math.max(0, i - 1)], f = q[Math.min(n - 1, i + 1)]; let nx = -(f[1] - e[1]), ny = f[0] - e[0]; const l = Math.hypot(nx, ny) || 1, t = i / (n - 1), s = t < 0.45 ? a + (b - a) * gl(t / 0.45) : b + (d - b) * gl((t - 0.45) / 0.55), h = g * s / 2 + (this.los() - 0.5) * dr; nx *= h / l; ny *= h / l; L.push([q[i][0] + nx, q[i][1] + ny]); R.push([q[i][0] - nx, q[i][1] - ny]); }
    return this.pole([...L, ...R.reverse()], kolor, o);
  }
  /** Laserunek: miękka plama gradientu. */
  plama(x, y, r, kolor, a = 0.5, ry = r, kat = 0) { const c = this.c; c.save(); c.translate(x, y); c.rotate(kat); c.scale(1, ry / r); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, przez(kolor, a)); g.addColorStop(0.55, przez(kolor, a * 0.6)); g.addColorStop(1, przez(kolor, 0)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); return this; }
  /** Białe kreskowanie „ożywek”: n kresek równoległych do linii p, coraz krótszych. */
  blik(p, g, n, odst, kolor = '#f1e6cc', a = 0.85) { const q = splajn(p, 6), m = q.length; for (let k = 0; k < n; k++) { const od = Math.round(m * (0.05 + k * 0.11)), d = Math.round(m * (1 - k * 0.1)), s = q.slice(od, d).map((v, i, A) => { const e = A[Math.max(0, i - 1)], f = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1; return [v[0] - (f[1] - e[1]) / l * odst * k, v[1] + (f[0] - e[0]) / l * odst * k]; }); if (s.length > 2) this.kreska(s, g * (1 - k * 0.12), kolor, { lamana: true, a: a * (1 - k * 0.1), ksz: [0.2, 1, 0.05] }); } return this; }
  tekst(t, x, y, h, kolor, o = {}) {
    return this.oba((c, z) => { c.font = `${o.waga ?? 400} ${h}px ${o.font ?? 'Ruslan'}`; c.textAlign = o.wyr ?? 'center'; c.textBaseline = o.linia ?? 'middle'; let s = 1; if (o.max) { const w = c.measureText(t).width; s = Math.min(1, o.max / w); } c.save(); c.translate(x, y); c.scale(s, o.sy ?? 1); c.globalAlpha = o.a ?? 1; if (o.obw) { c.lineWidth = o.obw; c.strokeStyle = z ? this.maska(o.mObw ?? {}) : o.kolObw; c.strokeText(t, 0, 0); } c.fillStyle = z ? this.maska(o) : kolor; c.fillText(t, 0, 0); c.restore(); });
  }
  szer(t, h, font = 'Ruslan') { this.c.font = `400 ${h}px ${font}`; return this.c.measureText(t).width; }
}
const gl = (t) => t * t * (3 - 2 * t);
const przez = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
/** Catmull-Rom przez punkty, n odcinków na przęsło. */
export function splajn(p, n = 8, zamk = false) {
  if (p.length < 3 && !zamk) return p.length === 2 ? Array.from({ length: n + 1 }, (_, i) => [p[0][0] + (p[1][0] - p[0][0]) * i / n, p[0][1] + (p[1][1] - p[0][1]) * i / n]) : p;
  const m = p.length, o = [], g = (i) => (zamk ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))]);
  for (let i = 0; i < (zamk ? m : m - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } }
  if (!zamk) o.push(p[m - 1]); return o;
}
export const lustro = (p) => p.map(([x, y]) => [-x, y]);
