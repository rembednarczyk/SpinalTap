// Koszt karpia i hologramu Neon Koi na jednej jakości: czas klatki przed/po/po/przed, wywołania, trójkąty, pamięć obrazów na karcie.
import { writeFileSync } from 'node:fs';
const { openGame, shoot, cameraNamed, chromium } = await import(process.env.ZDJECIA_LIB);
const [q] = process.argv.slice(2);
const licznik = () => {
  const P = WebGL2RenderingContext.prototype, ma = new Map(), rb = new Map(); let T = new Map(), R = null, akt = 0;
  const baj = (f) => ({ 0x8058: 4, 0x8C43: 4, 0x1908: 4, 0x1907: 4, 0x8229: 1, 0x822B: 2, 0x881A: 8, 0x8814: 16, 0x822D: 2, 0x822E: 4, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x8CAD: 8, 0x8230: 8 })[f] ?? 4;
  const o = (n, w) => { const s = P[n]; P[n] = function (...a) { w.call(this, a); return s.apply(this, a); }; };
  o('activeTexture', (a) => { akt = a[0]; });
  o('bindTexture', ([t, x]) => { T.set(`${akt}/${t}`, x); });
  const cel = (t) => { const c = t >= 0x8515 && t <= 0x851A ? 0x8513 : t; return T.get(`${akt}/${c}`); };
  const wpis = (x, k, b) => { if (!x) return; if (!ma.has(x)) ma.set(x, new Map()); ma.get(x).set(k, b); };
  o('texStorage2D', ([t, l, f, w, h]) => { let b = 0; for (let i = 0; i < l; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * baj(f); wpis(cel(t), 's', b * (t === 0x8513 ? 6 : 1)); });
  o('texStorage3D', ([t, l, f, w, h, d]) => { let b = 0; for (let i = 0; i < l; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * d * baj(f); wpis(cel(t), 's', b); });
  o('texImage2D', (a) => { const [t, l, f] = a; const s = a.length > 6 ? [a[3], a[4]] : [a[5]?.width ?? 0, a[5]?.height ?? 0]; wpis(cel(t), `${t}/${l}`, s[0] * s[1] * baj(f)); });
  o('texImage3D', ([t, l, f, w, h, d]) => wpis(cel(t), `${t}/${l}`, w * h * d * baj(f)));
  o('compressedTexImage2D', (a) => wpis(cel(a[0]), `${a[0]}/${a[1]}`, a[6]?.byteLength ?? 0));
  o('generateMipmap', ([t]) => { const m = ma.get(cel(t)); if (m && !m.has('s')) m.set('mip', [...m].filter(([k]) => k.endsWith('/0')).reduce((x, [, b]) => x + b, 0) / 3); });
  o('deleteTexture', ([x]) => ma.delete(x));
  o('bindRenderbuffer', ([, x]) => { R = x; });
  o('renderbufferStorage', ([, f, w, h]) => rb.set(R, w * h * baj(f)));
  o('renderbufferStorageMultisample', ([, n, f, w, h]) => rb.set(R, Math.max(1, n) * w * h * baj(f)));
  o('deleteRenderbuffer', ([x]) => rb.delete(x));
  globalThis.__karta = () => ({ obrazy: ma.size, tekstury: [...ma.values()].reduce((s, m) => s + [...m.values()].reduce((x, y) => x + y, 0), 0), bufory: [...rb.values()].reduce((x, y) => x + y, 0) });
};
const start = chromium.launch.bind(chromium);
chromium.launch = async (...a) => { const b = await start(...a), nowa = b.newPage.bind(b); b.newPage = async (...x) => { const p = await nowa(...x); await p.addInitScript(licznik); return p; }; return b; };
const K = { eye: { x: 293, y: 1.1, z: -76.5 }, at: { x: 314, y: 11.8, z: -87.5 }, fov: 66, shift: 0 };
// Sekunda świata: 1320 bez lotu, 1339.5 w locie nad deptakiem.
const CHWILE = { stoi: 1320, lot: 1339.5 }, W = { przed: {}, po: {} };
for (const co of ['przed', 'po', 'po', 'przed']) {
  const g = await openGame(co === 'po' ? process.env.DIST_PO : process.env.DIST_PRZED, `quality=${q}&weather=rain&crowd=off&traffic=off&look=full`, 22, [640, 360]);
  try {
    writeFileSync(`${process.env.OUT}/${q}-${co}-start.png`, await shoot(g.page, K));
    for (const [n, sek] of Object.entries(CHWILE)) {
      const r = await g.page.evaluate(async (sek) => {
        const s = window.__seki, kl = () => new Promise((ok) => requestAnimationFrame(() => ok())), k = async (ile) => { const o = s.frames(); while (s.frames() < o + ile) await kl(); };
        s.jump({ clock: { seconds: sek * 60 } }); s.step(1);
        await k(3); const ts = [];
        for (let i = 0; i < 9; i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); }
        return { ts, perf: s.perf(), karta: globalThis.__karta(), png: s.capture() };
      }, sek);
      writeFileSync(`${process.env.OUT}/${q}-${co}-${n}.png`, Buffer.from(r.png.slice(r.png.indexOf(',') + 1), 'base64')); delete r.png;
      (W[co][n] ??= []).push({ ...r, ts: r.ts.sort((a, b) => a - b) });
      const x = r.perf; console.log(q, co, n, `min ${r.ts[0].toFixed(0)} p50 ${r.ts[4].toFixed(0)} ms; wywołania ${x.drawCalls}, trójkąty ${x.activeTriangles}; obrazy ${r.karta.obrazy}, ${(r.karta.tekstury / 1e6).toFixed(2)} MB, bufory ${(r.karta.bufory / 1e6).toFixed(2)} MB`);
    }
  } finally { await g.stop(); }
}
writeFileSync(`${process.env.OUT}/${q}.json`, JSON.stringify(W));
const sr = (a) => a.reduce((x, y) => x + y) / a.length;
for (const n of Object.keys(CHWILE)) for (const i of [0, 4]) console.log(q, n, i === 0 ? 'min' : 'p50', `${(100 * (sr(W.po[n].map((r) => r.ts[i])) / sr(W.przed[n].map((r) => r.ts[i])) - 1)).toFixed(1)} %`);
