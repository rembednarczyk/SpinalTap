// Koszt plecaka (G-2149): 24 mieszkańców z plecakiem w kadrze; przed/po/po/przed na jednej maszynie.
import { writeFileSync } from 'node:fs';
const { openGame, chromium } = await import(process.env.ZDJECIA_LIB);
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

const W = { przed: [], po: [] };
for (const co of ['przed', 'po', 'po', 'przed']) {
  const t0 = Date.now();
  const g = await openGame(co === 'po' ? process.env.DIST_PO : process.env.DIST_PRZED, `quality=${q}&weather=clear&crowd=off&traffic=off`, 14, [640, 360]);
  const start = (Date.now() - t0) / 1000;
  try {
    const cdp = await g.page.context().newCDPSession(g.page); await cdp.send('Performance.enable');
    const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    const ubrani = await g.page.evaluate(async () => {
      const s = window.__seki, w = s.session.sim.world, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      const B = { x: 346, z: -93, yaw: Math.PI / 2 }, os = [Math.cos(B.yaw), -Math.sin(B.yaw)], pr = [Math.sin(B.yaw), Math.cos(B.yaw)];
      const pkt = (b, n) => ({ x: B.x + os[0] * b + pr[0] * n, z: B.z + os[1] * b + pr[1] * n });
      const seki = pkt(-14, -6); s.teleport(seki.x, seki.z, 0); s.step(2);
      const K = ['hina', 'nao', 'mei', 'kenta', 'ren'], y = s.state().player.y, t = performance.now();
      for (let i = 0; i < 24; i++) {
        const p = pkt((i % 8 - 3.5) * .8 + (i % 3) * .15, Math.floor(i / 8) * 1.8), q = { x: p.x, y, z: p.z }, yaw = B.yaw + (i % 3 - 1) * .3;
        w.add({ id: 900000 + i, position: q, prevPosition: q, yaw, prevYaw: yaw, pitch: 0, body: { radius: .38, height: 1.8 }, view: { kind: 'npc', preset: 'civilian', cast: K[i % 5] }, faction: 'civilians', velocity: { x: 0, y: 0, z: 0 }, health: { current: 50, max: 50 } });
      }
      s.step(2); const o = s.frames(); while (!(s.frames() > o + 1 && s.modelsLoading() === 0)) await kl();
      const ms = performance.now() - t, oko = pkt(0, -4.4), cel = pkt(0, 1);
      s.view({ x: oko.x, y: y + 1.75, z: oko.z }, { x: cel.x, y: y + 1, z: cel.z });
      const od = s.frames(); while (!(s.frames() > od + 4 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      return ms;
    });
    const a = await met();
    const r = await g.page.evaluate(async () => {
      const s = window.__seki, kl = () => new Promise((ok) => requestAnimationFrame(() => ok())), od = s.frames(), ts = [];
      for (let i = 0; i < 40; i++) { const t = performance.now(), f = s.frames(); while (s.frames() <= f) await kl(); ts.push((performance.now() - t) / (s.frames() - f)); }
      return { ts, klatek: s.frames() - od, perf: s.perf(), karta: globalThis.__karta(), obraz: await s.capture() };
    });
    const b = await met(), { obraz, ...bez } = r;
    writeFileSync(`${process.env.OUT}/${q}-${co}-${W[co].length}.png`, Buffer.from(obraz.slice(obraz.indexOf(',') + 1), 'base64'));
    const skrypt = 1000 * (b.ScriptDuration - a.ScriptDuration) / r.klatek, ts = r.ts.sort((x, y) => x - y), p = r.perf;
    W[co].push({ ...bez, start, ubrani, skrypt });
    console.log(q, co, `klatka p10 ${ts[4].toFixed(0)} p50 ${ts[20].toFixed(0)} ms; skrypt na procesorze ${skrypt.toFixed(1)} ms na klatkę; wywołania ${p.drawCalls}, trójkąty ${p.activeTriangles}, siatki ${p.activeMeshes}, materiały ${p.materials}; obrazy ${r.karta.obrazy}, ${(r.karta.tekstury / 1e6).toFixed(2)} MB; start ${start.toFixed(1)} s, ubranie 24 osób ${(ubrani / 1000).toFixed(1)} s`);
  } finally { await g.stop(); }
}
writeFileSync(`${process.env.OUT}/${q}.json`, JSON.stringify(W));
