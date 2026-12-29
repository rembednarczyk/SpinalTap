// node grab.mjs <dist> <out> "<params>" <godz> <w> <h> <kadry.json> <n1,n2>
// Zapisuje wejścia i wynik przebiegów pełnoekranowych (kreska, cień, mokra ulica) jednej klatki.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { gra, KADRY } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const [dist, out, par, godz, w, h, plik, lista] = process.argv.slice(2);
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const launch = chromium.launch.bind(chromium);
chromium.launch = async (o) => { const b = await launch(o), np = b.newPage.bind(b); b.newPage = async (x) => { const page = await np(x); await page.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype, ti = P.texImage2D, ts = P.texStorage2D;
  const mark = (gl, t, l, w, h, f) => { if (t === gl.TEXTURE_2D && l === 0) { const x = gl.getParameter(gl.TEXTURE_BINDING_2D); if (x) x.__dims = [w, h, f]; } };
  P.texImage2D = function (...a) { if (a.length >= 9) mark(this, a[0], a[1], a[3], a[4], a[2]); return ti.apply(this, a); };
  P.texStorage2D = function (...a) { mark(this, a[0], 0, a[3], a[4], a[2]); return ts.apply(this, a); };
}); return page; }; return b; };
const W = JSON.parse(readFileSync(plik, 'utf8'));
const g = await gra(dist, par, { godzina: +godz, w: +w, h: +h });
const page = g.page;
try {
  await page.evaluate(() => {
    const P = WebGL2RenderingContext.prototype;
    const NAMES = [['kreska', 'lineParams'], ['cien', 'tanHalf'], ['mokro-slad', 'wetTraceX'], ['mokro-mix', 'smallSampler']];
    globalThis.__grab = null;
    const kind = new WeakMap();
    const kindOf = (gl, p) => {
      if (kind.has(p)) return kind.get(p);
      const src = gl.getAttachedShaders(p).map((s) => gl.getShaderSource(s)).find((s) => s.includes('vUV') && !s.includes('gl_Position')) ?? '';
      const k = /uniform vec4 lineParams/.test(src) ? 'kreska' : true ? null : /uniform vec2 tanHalf/.test(src) ? 'cien' : /mirrored, at half the size|uniform sampler2D smallSampler/.test(src) ? 'mokro-mix' : /uniform vec2 size;/.test(src) && /wetMark/.test(src) ? 'mokro-slad' : /sampleAt\(/.test(src) ? 'cien-rozmycie' : null;
      const v = k && { k, src, vs: gl.getAttachedShaders(p).map((s) => gl.getShaderSource(s)).find((s) => s.includes('gl_Position')) };
      kind.set(p, v); return v;
    };
    const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const grab = (gl, info, p) => {
      const rec = { kind: info.k, src: info.src, vs: info.vs, uniforms: {}, textures: {}, viewport: [...gl.getParameter(gl.VIEWPORT)] };
      const active0 = gl.getParameter(gl.ACTIVE_TEXTURE), rfb = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pbo = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const u = gl.getActiveUniform(p, i), base = u.name.replace('[0]', '');
        if (u.type === gl.SAMPLER_3D) { rec.uniforms[base] = { type: u.type, skip: true }; continue; }
        if (u.type === gl.SAMPLER_2D) {
          const unit = gl.getUniform(p, gl.getUniformLocation(p, u.name));
          gl.activeTexture(gl.TEXTURE0 + unit);
          const tex = gl.getParameter(gl.TEXTURE_BINDING_2D);
          const par = {}; for (const q of ['TEXTURE_MIN_FILTER', 'TEXTURE_MAG_FILTER', 'TEXTURE_WRAP_S', 'TEXTURE_WRAP_T']) par[q] = gl.getTexParameter(gl.TEXTURE_2D, gl[q]);
          const an = gl.getExtension('EXT_texture_filter_anisotropic'); par.aniso = an ? gl.getTexParameter(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT) : 1;
          const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
          rec.textures[base] = { tex: globalThis.__texId(tex), par, ok: gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE, dims: tex.__dims, unit };
          const [tw, th, ifmt] = tex.__dims ?? [];
          if (tw) {
            let data;
            const red = gl.getFramebufferAttachmentParameter(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.FRAMEBUFFER_ATTACHMENT_RED_SIZE);
            const ct = gl.getFramebufferAttachmentParameter(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE);
            rec.textures[base].red = red;
            if (red === 10) { const a = new Uint32Array(tw * th); gl.readPixels(0, 0, tw, th, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, a); data = new Uint8Array(a.buffer); rec.textures[base].as = 'rgb10a2'; }
            else if (ct === gl.FLOAT) { const g4 = gl.getFramebufferAttachmentParameter(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.FRAMEBUFFER_ATTACHMENT_GREEN_SIZE); const a = new Float32Array(tw * th * 4); gl.readPixels(0, 0, tw, th, gl.RGBA, gl.FLOAT, a); if (!g4) { const b = new Float32Array(tw * th); for (let k = 0; k < b.length; k++) b[k] = a[4 * k]; data = new Uint8Array(b.buffer); rec.textures[base].as = 'r32f'; } else { data = new Uint8Array(a.buffer); rec.textures[base].as = 'rgba32f'; } }
            else { const a = new Uint8Array(tw * th * 4); gl.readPixels(0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, a); data = a; rec.textures[base].as = 'rgba8'; }
            rec.textures[base].err = gl.getError();
            rec.textures[base].data = b64(data);
          }
          gl.deleteFramebuffer(fb);
        } else { const len = u.size; const vals = []; for (let j = 0; j < len; j++) { const v = gl.getUniform(p, gl.getUniformLocation(p, len > 1 ? `${base}[${j}]` : u.name)); vals.push(...(typeof v === 'number' ? [v] : [...v])); } rec.uniforms[base] = { type: u.type, size: len, v: vals }; }
      }
      gl.activeTexture(active0); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rfb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      return rec;
    };
    let ids = new WeakMap(), next = 1; globalThis.__texId = (t) => { if (!ids.has(t)) ids.set(t, next++); return ids.get(t); };
    for (const name of ['drawElements', 'drawArrays']) {
      const real = P[name];
      P[name] = function (...a) {
        const g = globalThis.__grab;
        if (!g || this.__inGrab) return real.apply(this, a);
        const p = this.getParameter(this.CURRENT_PROGRAM), info = p && kindOf(this, p);
        if (!info || g[info.k]) return real.apply(this, a);
        const rec = grab(this, info, p);
        real.apply(this, a);
        const [x, y, vw, vh] = rec.viewport, o = new Uint8Array(vw * vh * 4), pbo = this.getParameter(this.PIXEL_PACK_BUFFER_BINDING), rfb = this.getParameter(this.READ_FRAMEBUFFER_BINDING);
        this.bindBuffer(this.PIXEL_PACK_BUFFER, null); this.bindFramebuffer(this.READ_FRAMEBUFFER, this.getParameter(this.DRAW_FRAMEBUFFER_BINDING));
        this.readPixels(x, y, vw, vh, this.RGBA, this.UNSIGNED_BYTE, o); rec.outErr = this.getError(); rec.samples = this.getParameter(this.SAMPLES); rec.out = b64(o);
        this.bindBuffer(this.PIXEL_PACK_BUFFER, pbo); this.bindFramebuffer(this.READ_FRAMEBUFFER, rfb);
        g[info.k] = rec;
      };
    }
  });
  for (const n of lista.split(',')) { const wym = /_(\d+)x(\d+)$/.exec(n); if (wym) { await page.setViewportSize({ width: +wym[1], height: +wym[2] }); await page.waitForTimeout(1500); }
    const o = W[n] ?? KADRY[n];
    await page.evaluate(async ({ oko, cel, fov, przes = 0 }) => {
      const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      const d = Math.hypot(cel.x - oko.x, cel.z - oko.z) || 1;
      s.teleport(oko.x - (cel.x - oko.x) / d * 14, oko.z - (cel.z - oko.z) / d * 14, 0); s.step(1);
      globalThis.__kadr = fov ? { fov: fov * Math.PI / 180, przes } : null;
      s.view(oko, cel);
      const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      globalThis.__grab = {}; const od2 = s.frames(); while (s.frames() < od2 + 2) await kl();
    }, o);
    
    mkdirSync(`${out}/${n}`, { recursive: true });
    
    for (const k of await page.evaluate(() => Object.keys(globalThis.__grab))) {
      const head = await page.evaluate((k) => { const r = globalThis.__grab[k]; return { ...r, out: r.out.length, textures: Object.fromEntries(Object.entries(r.textures).map(([n, t]) => [n, { ...t, data: t.data?.length }])) }; }, k);
      const part = async (path) => { let s = ''; const len = await page.evaluate(([k, p]) => (p ? globalThis.__grab[k].textures[p].data : globalThis.__grab[k].out)?.length ?? 0, [k, path]); for (let i = 0; i < len; i += 8e6) s += await page.evaluate(([k, p, i]) => (p ? globalThis.__grab[k].textures[p].data : globalThis.__grab[k].out).slice(i, i + 8e6), [k, path, i]); return Buffer.from(s, 'base64'); };
      for (const t of Object.keys(head.textures)) writeFileSync(`${out}/${n}/${k}.${t}.gz`, gzipSync(await part(t), { level: 1 }));
      writeFileSync(`${out}/${n}/${k}.out.gz`, gzipSync(await part(null), { level: 1 }));
      writeFileSync(`${out}/${n}/${k}.json`, JSON.stringify(head, null, 1));
    }
    await page.evaluate(() => { globalThis.__grab = null; });
    console.log(n, 'ok');
  }
} finally { await g.stop(); }
