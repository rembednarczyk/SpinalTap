// Atlas szyldów. Napisy to nazwy z gry; japońskie są prawdziwymi słowami dobranymi do lokalu.
import * as THREE from 'three';
import raj from './fonty/raj.woff2'; import rajE from './fonty/raj-ext.woff2'; import dela from './fonty/dela.woff2'; import zen from './fonty/zen.woff2';
const EXT = 'U+0100-02BA,U+1E00-1E9F'; let g0 = null;
export const czcionki = () => (g0 ??= Promise.all([[raj, 'PM Raj', null], [rajE, 'PM Raj', EXT], [dela, 'PM Dela', null], [zen, 'PM Zen', null]].map(async ([d, n, u]) => { const f = new FontFace(n, `url(${d})`, u ? { unicodeRange: u } : {}); await f.load(); document.fonts.add(f); })));
const JP = /[\u3000-\u9fff\u30a0-\u30ff]/;
export const F = { raj: '"PM Raj"', dela: '"PM Dela"', zen: '"PM Zen"' };

/** Rura neonowa: poświata, barwna obwódka, biały rdzeń. */
function neon(g, rys, k, gr) {
  g.lineJoin = g.lineCap = 'round'; g.save(); g.globalCompositeOperation = 'lighter';
  g.shadowColor = k; g.shadowBlur = gr * 5; g.strokeStyle = k; g.globalAlpha = 0.55; g.lineWidth = gr * 1.6; rys(); g.shadowBlur = gr * 2; g.globalAlpha = 0.9; g.lineWidth = gr * 1.25; rys(); g.restore();
  g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = k; g.lineWidth = gr * 1.15; rys(); g.globalAlpha = 0.75; g.strokeStyle = '#fff'; g.lineWidth = gr * 0.30; rys(); g.restore();
}
const ramka = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
/** Wielkość kroju dobrana do prostokąta. */
function dobierz(g, t, w, h, font) { g.font = `100px ${font}`; const m = g.measureText(t), a = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; const r = Math.min(w / m.width, h / a) * 100; g.font = `${r}px ${font}`; const q = g.measureText(t); return { r, dy: (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2 }; }

/**
 * s: { t: 'tekst' albo ['wiersz', 'wiersz'], w, h (metry), k: kolor, styl: 'rura'|'pelny'|'kaseton'|'ramka', pion: znaki jeden pod drugim, jp: drobny podpis, rys: funkcja ikony }
 */
function maluj(g, s, X, Y, W, H) {
  g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const m = Math.min(W, H), st = s.styl ?? 'rura', k = s.k;
  if (st === 'kaseton') { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, s.tlo ?? k); q.addColorStop(1, s.tlo2 ?? s.tlo ?? k); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, W, m * 0.05); g.fillRect(0, H - m * 0.05, W, m * 0.05); }
  else { g.fillStyle = s.tlo ?? '#07060d'; g.fillRect(0, 0, W, H); if (st !== 'holo') { const b = m * (s.pion ? 0.10 : 0.09); neon(g, () => ramka(g, b, b, W - 2 * b, H - 2 * b, m * 0.06), s.rk ?? k, m * 0.035); } }
  const ma = m * (st === 'kaseton' ? 0.12 : 0.21), x0 = ma, w0 = W - 2 * ma; let y0 = ma, h0 = H - 2 * ma; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  if (s.rys) { const gorny = s.gora || H > W * 1.2, hi = gorny ? Math.min(h0 * (s.gora ?? 0.4), w0) : h0; g.save(); if (gorny) { s.rys(g, x0, y0, w0, hi, (f, kk = k, gr = m * 0.03) => neon(g, f, kk, gr), k); y0 += hi + m * 0.08; h0 -= hi + m * 0.08; } else { s.rys(g, 0, 0, W, H, (f, kk = k, gr = m * 0.03) => neon(g, f, kk, gr), k); } g.restore(); }
  const linie = s.t ? (Array.isArray(s.t) ? s.t : [s.t]) : [];
  const pisz = (t, cx, cy, w, h, kk, wag) => { const font = s.font ? F[s.font] : JP.test(t) ? F.dela : F.raj; const { r, dy } = dobierz(g, t, w, h, font); if (st === 'kaseton') { g.fillStyle = s.kt ?? '#120a16'; g.fillText(t, cx, cy + dy); } else if (st === 'pelny' || s.pelne) { g.save(); g.shadowColor = kk; g.shadowBlur = r * (st === 'holo' ? 0.10 : 0.35); g.fillStyle = kk; g.fillText(t, cx, cy + dy); g.shadowBlur = r * 0.12; g.fillText(t, cx, cy + dy); g.restore(); g.save(); g.globalAlpha = 0.34; g.fillStyle = '#fff'; g.lineWidth = r * 0.035; g.strokeStyle = kk; g.fillText(t, cx, cy + dy); g.strokeText(t, cx, cy + dy); g.restore(); } else { neon(g, () => g.strokeText(t, cx, cy + dy), kk, r * (JP.test(t) ? 0.055 : 0.075)); } };
  if (s.pion && linie.length) { const zn = [...linie[0]], jp = JP.test(linie[0]), hz = h0 / zn.length; zn.forEach((z, i) => { const cy = y0 + hz * (i + 0.5), r = Math.min(hz * 0.84, w0) / 2; if (z === 'ー') { const f = () => { g.beginPath(); g.moveTo(W / 2, cy - r * 0.8); g.lineTo(W / 2, cy + r * 0.7); g.lineTo(W / 2 - r * 0.2, cy + r * 0.5); g.stroke(); }; if (st === 'kaseton') { g.strokeStyle = s.kt; g.lineWidth = r * 0.28; f(); } else neon(g, f, k, st === 'pelny' ? r * 0.26 : r * 0.11); } else pisz(z, W / 2, cy, w0 * (jp ? 0.96 : 0.8), r * 2, k); }); }
  else if (linie.length) { const wagi = s.wagi ?? linie.map((_, i) => (i ? 0.55 : 1)), su = wagi.reduce((a, b) => a + b, 0) + 0.18 * (linie.length - 1); let y = y0; linie.forEach((t, i) => { const h = h0 * wagi[i] / su; pisz(t, W / 2, y + h / 2, w0, h * 0.96, s.kl?.[i] ?? k); y += h + h0 * 0.18 / su; }); }
  g.restore();
}
/** Układa listę szyldów na półkach atlasu i maluje. Zwraca { tex, r: Map(id → [u0, v0, u1, v1]) }. */
export function atlas(lista, rozm) {
  const c = document.createElement('canvas'); c.width = c.height = rozm; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, rozm, rozm);
  const maPx = (s) => { const px = (s.px ?? 128) * rozm / 4096; let W = s.w * px, H = s.h * px; const k = Math.min(1, rozm * 0.46 / Math.max(W, H)); return [Math.max(8, Math.round(W * k)), Math.max(8, Math.round(H * k))]; };
  const el = lista.map((s) => ({ s, wh: maPx(s) })).sort((a, b) => b.wh[1] - a.wh[1]); let x = 4, y = 4, hp = 0; const r = new Map();
  for (const { s, wh: [W, H] } of el) { if (x + W + 8 > rozm) { x = 4; y += hp + 8; hp = 0; } if (y + H + 4 > rozm) { console.warn('atlas pełny', s.id); r.set(s.id, [0, 0, 0.001, 0.001]); continue; } maluj(g, s, x, y, W, H); r.set(s.id, [x / rozm, 1 - (y + H) / rozm, (x + W) / rozm, 1 - y / rozm]); x += W + 8; hp = Math.max(hp, H); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return { tex: t, r, wys: (y + hp) / rozm, c };
}
