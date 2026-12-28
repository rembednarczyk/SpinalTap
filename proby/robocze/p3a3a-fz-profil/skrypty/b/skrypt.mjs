// Co kosztuje w ścianach centrum na low: ta sama gra, ten sam dist, podmiana jednej funkcji shadera na pustą.
import { writeFileSync } from 'node:fs';
const { openGame, shoot, chromium } = await import(process.env.ZDJECIA_LIB);
const [grupa] = process.argv.slice(2);
const wstaw = (podpis, tekst) => ({ podpis, tekst });
const V = {
  baza: [],
  bezZuzycia: [wstaw('vec3 wallWear(', 'return albedo;')],
  bezPedzla: [wstaw('vec2 wallCoat(', 'return vec2(1.55, 0.45);')],
  bezUbytkow: [wstaw('float wearSpots(', 'return -9.0;')],
  bezSieci: [wstaw('float wearField(', 'p = vec2(9.0); hs = vec2(0.0); way = vec2(0.0); return 0.0;'), wstaw('vec2 phonePanel(', 'return vec2(0.0);')],
  bezBarwy: [wstaw('vec3 wearLit(', 'return house;')],
  bezBloków: [wstaw('float wearBlock(', 'return 1.0;')],
  bezSzumow: [{ z: /texture2D\(wearSampler,\s*q \/ (0\.9|3\.0) \+ house\)/g, na: 'vec4(0.5, 0.5, 0.0, 0.0)' }],
};
const G = { a: ['baza', 'bezZuzycia', 'bezPedzla', 'bezUbytkow', 'baza'], b: ['baza', 'bezSieci', 'bezBarwy', 'bezBloków', 'baza'], c: ['baza', 'bezSzumow', 'bezZuzycia', 'bezPedzla', 'baza'] }[grupa];
let teraz = [];
const start = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const b = await start(...a), nowa = b.newPage.bind(b);
  b.newPage = async (...x) => {
    const p = await nowa(...x);
    await p.addInitScript((lista) => {
      const P = WebGL2RenderingContext.prototype, s = P.shaderSource; globalThis.__lat = 0;
      P.shaderSource = function (sh, t) {
        for (const l of lista) {
          if (l.podpis) { let i = t.indexOf(l.podpis); while (i >= 0) { const o = t.indexOf('{', i), sr = t.indexOf(';', i); if (o >= 0 && (sr < 0 || o < sr)) { t = t.slice(0, o + 1) + l.tekst + t.slice(o + 1); globalThis.__lat++; break; } i = t.indexOf(l.podpis, i + 1); } }
          else t = t.replace(new RegExp(l.z, 'g'), () => { globalThis.__lat++; return l.na; });
        }
        return s.call(this, sh, t);
      };
    }, teraz.map((l) => (l.z ? { z: l.z.source, na: l.na } : l)));
    return p;
  };
  return b;
};
const K = { pla: { eye: { x: 334, y: 1.7, z: -84 }, at: { x: 331, y: 5, z: -73 }, fov: 60, shift: 0 }, koi: { eye: { x: 318, y: 1.7, z: -85 }, at: { x: 316.4, y: 6, z: -97 }, fov: 60, shift: 0 } };
const W = {};
for (const [nr, w] of G.entries()) {
  teraz = V[w];
  const g = await openGame(process.env.DIST_PO, 'quality=low&weather=rain&crowd=off&traffic=off&look=full,elewacje', 22, [640, 360]);
  try {
    for (const n of ['pla', 'koi']) {
      const png = await shoot(g.page, K[n]); if (nr < 4) writeFileSync(`${process.env.OUT}/${grupa}-${w}-${n}.png`, png);
      const r = await g.page.evaluate(async () => {
        const s = window.__seki, kl = () => new Promise((ok) => requestAnimationFrame(() => ok())), k = async (ile) => { const o = s.frames(); while (s.frames() < o + ile) await kl(); };
        await k(3); const ts = [];
        for (let i = 0; i < 12; i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); }
        return { ts, lat: globalThis.__lat };
      });
      r.ts.sort((a, b) => a - b); (W[n] ??= []).push({ w, p50: r.ts[6], p25: r.ts[3] });
      console.log(grupa, w, n, `p25 ${r.ts[3].toFixed(0)} p50 ${r.ts[6].toFixed(0)} ms, podmian ${r.lat}`);
    }
  } finally { await g.stop(); }
}
for (const n of ['pla', 'koi']) { const b = W[n].filter((x) => x.w === 'baza').map((x) => x.p50), sr = b.reduce((x, y) => x + y) / b.length; for (const x of W[n]) console.log(grupa, n, x.w, `${(100 * (x.p50 / sr - 1)).toFixed(1)} %`); }
