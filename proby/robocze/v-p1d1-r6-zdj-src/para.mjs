import { join } from 'node:path'; import { writeFileSync, mkdirSync } from 'node:fs';
const { serve, chromium } = await import(process.env.ZDJECIA_LIB); const OUT = process.env.OUT;
const HOOK = () => {
  const P = WebGL2RenderingContext.prototype, G = (globalThis.__g = { paint: new Set(), cur: null, want: 0, out: [], src: [], time: false, times: [], draws: 0, fs: 0, tex: new Map() });
  const wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, o, a); }; };
  G.offs = new Map(); G.off = 0; G.cut = {};
  const T = [['vec3 wallPaint(vec3 albedo, vec2 q0, vec2 meta, vec3 n, vec3 p, float night) {', 'return albedo;'], ['vec3 wallShade(vec3 color) {', 'return color;'], ['float dabAt(vec2 q) {', 'return 1.0;'], ['vec2 brushedAt(vec2 q) {', 'return q;'], ['void settsClear(vec2 w) {', '{ settsSeen = 1.0; coursesSeen = 0.0; courseHalf = 0.0; return; }']];
  wrap('shaderSource', function (o, a) {
    let t = a[1]; G.src.push(t);
    if (t.includes('uniform sampler2D paintSampler;') && t.includes(T[2][0])) { t = t.replace('uniform sampler2D paintSampler;', 'uniform float vOffTest;\nuniform sampler2D paintSampler;'); for (const [h, r] of T) if (t.includes(h)) { t = t.replace(h, h + '\n  if (vOffTest > 0.5) ' + r); G.cut[r] = (G.cut[r] ?? 0) + 1; } }
    const q = 'if (much > 0.0 && paint.z > 0.0)';
    if (t.includes(q)) { t = t.replace(q, 'if (much > 0.0 && paint.z > 0.0 && (vOffTest < 0.5 || vOffTest > 1.5))').replace('uniform vec3 paint;', 'uniform vec3 paint;\nuniform float vOffTest;'); G.cut.pedzel = (G.cut.pedzel ?? 0) + 1; }
    return o.call(this, a[0], t);
  });
  wrap('attachShader', function (o, a) { const t = this.getShaderSource(a[1]) ?? ''; if (t.includes('float brushed(')) G.paint.add(a[0]); return o.apply(this, a); });
  wrap('useProgram', function (o, a) { G.cur = a[0]; const r = o.apply(this, a); if (a[0]) { if (!G.offs.has(a[0])) G.offs.set(a[0], this.getUniformLocation(a[0], 'vOffTest')); const l = G.offs.get(a[0]); if (l) this.uniform1f(l, G.off); } return r; });
  const px = (gl) => { const b = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); };
  wrap('drawElements', function (o, a) {
    G.draws++; if (a[1] === 6) G.fs++;
    const on = G.paint.has(G.cur);
    if (!on || !(G.want || G.time)) return o.apply(this, a);
    if (G.time) { px(this); const t = performance.now(); o.apply(this, a); px(this); G.times.push(performance.now() - t); }
    else o.apply(this, a);
    if (!G.want) return;
    G.want--;
    const [, , w, h] = this.getParameter(this.VIEWPORT), out = new Uint8Array(w * h * 4), inn = new Uint8Array(w * h * 4);
    this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, out);
    const unit = this.getUniform(G.cur, this.getUniformLocation(G.cur, 'textureSampler')), act = this.getParameter(this.ACTIVE_TEXTURE);
    this.activeTexture(this.TEXTURE0 + unit); const tex = this.getParameter(this.TEXTURE_BINDING_2D); this.activeTexture(act);
    const old = this.getParameter(this.READ_FRAMEBUFFER_BINDING), fb = this.createFramebuffer();
    this.bindFramebuffer(this.READ_FRAMEBUFFER, fb); this.framebufferTexture2D(this.READ_FRAMEBUFFER, this.COLOR_ATTACHMENT0, this.TEXTURE_2D, tex, 0);
    this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, inn); this.bindFramebuffer(this.READ_FRAMEBUFFER, old); this.deleteFramebuffer(fb);
    G.out.push({ w, h, inn, out, z: this.getUniform(G.cur, this.getUniformLocation(G.cur, 'paint')) });
  });
};
const gotowe = (page) => page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl(); });
async function klatka(page, plik, { raw = true, capture = true, off = 0, czekaj = true } = {}) {
  if (czekaj) await gotowe(page);
  await page.evaluate((v) => { globalThis.__g.off = v; }, off);
  const r = await page.evaluate(async ({ raw, capture }) => {
    const s = window.__seki, G = globalThis.__g, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    const b64 = (u) => { let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); };
    G.out = []; G.want = raw ? 1 : 0; G.draws = 0; G.fs = 0;
    const png = capture ? s.capture() : null; if (raw && !G.out.length) { const od = s.frames(); while (s.frames() <= od) await kl(); }
    const o = G.out[0]; G.want = 0;
    return { png, draws: G.draws, fs: G.fs, raw: o ? { w: o.w, h: o.h, inn: b64(o.inn), out: b64(o.out), z: [...o.z] } : null };
  }, { raw, capture });
  mkdirSync(plik.replace(/\/[^/]*$/, ''), { recursive: true });
  if (r.png) writeFileSync(plik + '.png', Buffer.from(r.png.slice(r.png.indexOf(',') + 1), 'base64'));
  if (r.raw) { const inn = Buffer.from(r.raw.inn, 'base64'), out = Buffer.from(r.raw.out, 'base64'), c = {};
    for (let i = 0; i < inn.length; i += 4) { const m = inn[i + 3], k = m >= 254 ? 'swiat' : m === 253 ? 'czyste253' : m === 252 ? 'cienko252' : 'znak<252'; const x = (c[k] ??= { px: 0, zmienione: 0, maks: 0 }); x.px++; const d = Math.max(Math.abs(inn[i] - out[i]), Math.abs(inn[i + 1] - out[i + 1]), Math.abs(inn[i + 2] - out[i + 2])); if (d > 0) x.zmienione++; if (d > x.maks) x.maks = d; }
    r.c = c; writeFileSync(plik + '.json', JSON.stringify({ w: r.raw.w, h: r.raw.h, z: r.raw.z, znaki: c })); }
  console.log(plik.split('/').pop(), 'rysowań', r.draws, 'pełnoekranowych(6)', r.fs, 'paint', r.raw?.z, JSON.stringify(r.c));
  return r;
}

const site = await serve(process.env.DIST_PO), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 1280, height: 720 } }); page.on('pageerror', (e) => console.log('[blad]', e.message));
await page.addInitScript(HOOK); await page.goto(`${site.url}?seed=3&weather=rain&look=full,farba${process.argv[2] === 'low' ? '&quality=low' : ''}`);
await page.evaluate(async () => { const end = performance.now() + 300000; for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } if (performance.now() > end) throw new Error('brak ' + n); await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); s.jump({ clock: { seconds: 22 * 3600 } }); s.step(1); });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
try { for (const [n, d] of [['para3', 3.2], ['para12', 12]]) {
  await page.evaluate(async (d) => { const s = window.__seki, W = s.session.sim.world, x = 312, z = -83.8; await s.tilesAt(x, z); s.teleport(x, z, 0); s.step(30, {}); const y = s.session.sim.player().position.y;
    const st = (id, preset, o) => { let e = [...W].find((q) => q.id === id); if (!e) e = W.add({ id, position: { x: 0, y, z: 0 }, prevPosition: { x: 0, y, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0, body: s.session.sim.player().body, view: { kind: 'enemy', preset, look: 5 }, velocity: { x: 0, y: 0, z: 0 } }); e.position = { x: x + o, y, z }; e.prevPosition = e.position; e.yaw = e.prevYaw = 0; };
    st(990001, 'ganger', 1.1); st(990002, 'corpo', -1.1); s.step(1); s.view({ x: x + 0.3, y: y + 1.6, z: z + d + 0.8 }, { x, y: y + 1, z }); }, d);
  await gotowe(page); await page.waitForTimeout(6000);
  for (let k = 0; k < 3; k++) { await klatka(page, join(OUT, `${n}-${k}-z`), { off: 0, czekaj: false }); }
} console.log(JSON.stringify(await page.evaluate(() => globalThis.__g.cut))); } finally { await b.close(); site.stop(); }
