// Odczyty i nadmiar rysowania przebiegu obrazu na piksel, oraz ten sam kadr z kaflami mgły i bez nich. args: jakosc kadry [WxH] [ab]
import { writeFileSync } from 'node:fs';
const { openGame, shoot, cameraNamed, chromium } = await import(process.env.ZDJECIA_LIB);
const [q, kadry, rozm = '1833x616', ab = '', godz = '22', tylko = 'przed,po'] = process.argv.slice(2);
const WLASNE = { rynek: { eye: { x: 531, y: 3, z: -53 }, at: { x: 560, y: 6, z: -80 } }, krakowskie: { eye: { x: 360, y: 1.7, z: -88 }, at: { x: 400, y: 2.5, z: -92 } } };
const kamera = (n) => (WLASNE[n] ? { ...cameraNamed('mega'), ...WLASNE[n], fov: 60, shift: 0, seki: undefined } : cameraNamed(n));
const R = rozm.split('x').map(Number);
const hak = () => {
  const P = WebGL2RenderingContext.prototype, o = {}; for (const n of ['shaderSource', 'useProgram', 'attachShader', 'linkProgram', 'bindFramebuffer', 'clear', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'viewport']) o[n] = P[n];
  const S = globalThis.__L = { tryb: 0, cel: null, wynik: {}, ile: {}, bledy: 0 };
  const toon = new WeakSet(), lic = new WeakMap(); let prog = null, fb = null, vp = [0, 0, 0, 0], rys = false;
  const zamien = (s) => {
    const out = [...s.matchAll(/^\s*(?:layout\s*\([^)]*\)\s*)?out\s+(?:highp\s+|mediump\s+)?vec4\s+(\w+)/gm)];
    if (out.length !== 1 || !/void\s+main\s*\(/.test(s) || !s.startsWith('#version 300')) return null;
    const m = [...s.matchAll(/\b(texture|textureLod|textureGrad|texelFetch|textureProj)\s*\(/g)].reverse();
    for (const x of m) {
      let i = x.index + x[0].length, g = 1; while (g && i < s.length) { const c = s[i++]; if (c === '(') g++; else if (c === ')') g--; }
      const n = /^\s*(\w+)/.exec(s.slice(x.index + x[0].length))[1];
      const k = { neonMist: 'qLiczA.x+=1.0,', neonTiles: 'qLiczA.y+=1.0,', neonField: 'qLiczB.x+=1.0,', neonOnStreet: 'qLiczB.y+=1.0,' }[n] ?? '';
      s = `${s.slice(0, x.index)}(qLiczA.z+=1.0,${k}${s.slice(x.index, i)})${s.slice(i)}`;
    }
    s = s.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void qLiczMain()') + `\nvoid main(){ qLiczMain(); if(qLiczTryb>1.5) ${out[0][1]}=vec4(qLiczB.xyz,1.0)/255.0; else if(qLiczTryb>0.5) ${out[0][1]}=vec4(qLiczA.xyz,1.0)/255.0; }\n`;
    const at = s.search(/^(precision|in |out |uniform|layout|const|highp|struct|flat)/m);
    return `${s.slice(0, at)}highp vec4 qLiczA=vec4(0.0);highp vec4 qLiczB=vec4(0.0);uniform highp float qLiczTryb;\n${s.slice(at)}`;
  };
  P.shaderSource = function (sh, s) { if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER) { if (s.includes('pointClipY')) toon.add(sh); const z = zamien(s); if (z) { lic.set(sh, s); s = z; } } return o.shaderSource.call(this, sh, s); };
  const zbuduj = P.compileShader; P.compileShader = function (sh) { zbuduj.call(this, sh); const stary = lic.get(sh); if (typeof stary === 'string' && !this.getShaderParameter(sh, this.COMPILE_STATUS)) { console.warn('LICZ nie buduje: ' + this.getShaderInfoLog(sh).slice(0, 300)); S.pominiete = (S.pominiete ?? 0) + 1; lic.delete(sh); o.shaderSource.call(this, sh, stary); zbuduj.call(this, sh); } };
  P.attachShader = function (p, sh) { if (toon.has(sh)) toon.add(p); if (lic.has(sh)) lic.set(p, { u: undefined }); return o.attachShader.call(this, p, sh); };
  P.useProgram = function (p) { prog = p; return o.useProgram.call(this, p); };
  P.viewport = function (...a) { vp = a; return o.viewport.apply(this, a); };
  const koniec = (gl) => {
    const [w, h] = [vp[2], vp[3]]; rys = false; const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), tb = gl.getParameter(gl.TEXTURE_BINDING_2D), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    while (gl.getError());
    for (const [int, typ] of [[gl.RGBA8, gl.UNSIGNED_BYTE], [gl.RGBA16F, gl.HALF_FLOAT]]) {
      const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, int, w, h);
      o.bindFramebuffer.call(gl, gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      o.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, S.cel); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      const e = gl.getError(); o.bindFramebuffer.call(gl, gl.FRAMEBUFFER, f);
      const d = typ === gl.UNSIGNED_BYTE ? new Uint8Array(w * h * 4) : new Float32Array(w * h * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, typ === gl.UNSIGNED_BYTE ? typ : gl.FLOAT, d);
      const e2 = gl.getError(); gl.deleteTexture(t); gl.deleteFramebuffer(f);
      if (e || e2) { S.bledy++; continue; }
      const k = typ === gl.UNSIGNED_BYTE ? 1 : 255, s = [0, 0, 0, 0], mx = [0, 0, 0, 0]; for (let i = 0; i < d.length; i++) { const v = d[i] * k; s[i & 3] += v; if (v > mx[i & 3]) mx[i & 3] = v; }
      S.wynik[S.tryb] = { na: s.map((v) => +(v / (w * h)).toFixed(3)), maks: mx.map(Math.round), w, h, typ: int === gl.RGBA8 ? 'rgba8' : 'rgba16f', rysunki: S.ile[S.tryb] }; break;
    }
    gl.bindTexture(gl.TEXTURE_2D, tb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); o.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, was); S.tryb = 0;
  };
  P.bindFramebuffer = function (t, f) { if (S.tryb && rys && fb === S.cel && f !== S.cel && t !== this.READ_FRAMEBUFFER) koniec(this); else if (S.tryb && rys && t === this.READ_FRAMEBUFFER && f === S.cel) koniec(this); if (t !== this.READ_FRAMEBUFFER) fb = f; return o.bindFramebuffer.call(this, t, f); };
  P.clear = function (m) { if (S.tryb && fb === S.cel && m & this.COLOR_BUFFER_BIT) { const c = this.getParameter(this.COLOR_CLEAR_VALUE); this.clearColor(0, 0, 0, 0); o.clear.call(this, m); this.clearColor(...c); return; } return o.clear.call(this, m); };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) P[n] = function (...a) {
    if (S.szukaj && toon.has(prog) && vp[2] === S.szukaj[0] && vp[3] === S.szukaj[1]) { S.cel = fb; S.szukaj = null; }
    const l = lic.get(prog), na = S.tryb && fb === S.cel && l;
    if (!na) return o[n].apply(this, a);
    rys = true; S.ile[S.tryb] = (S.ile[S.tryb] ?? 0) + 1;
    if (l.u === undefined) l.u = this.getUniformLocation(prog, 'qLiczTryb');
    const g = (x) => this.getParameter(x), b = g(this.BLEND), f = [this.BLEND_SRC_RGB, this.BLEND_DST_RGB, this.BLEND_SRC_ALPHA, this.BLEND_DST_ALPHA].map(g), e = [this.BLEND_EQUATION_RGB, this.BLEND_EQUATION_ALPHA].map(g), cm = g(this.COLOR_WRITEMASK);
    this.enable(this.BLEND); this.blendFunc(this.ONE, this.ONE); this.blendEquation(this.FUNC_ADD); this.colorMask(true, true, true, true); this.uniform1f(l.u, S.tryb);
    const r = o[n].apply(this, a);
    this.uniform1f(l.u, 0); if (!b) this.disable(this.BLEND); this.blendFuncSeparate(...f); this.blendEquationSeparate(...e); this.colorMask(...cm); return r;
  };
};
const start = chromium.launch.bind(chromium);
chromium.launch = async (...a) => { const b = await start(...a), nowa = b.newPage.bind(b); b.newPage = async (...x) => { const p = await nowa(...x); if (!ab || ab === 'licz') await p.addInitScript(hak); p.on('console', (m) => { if (/LICZ|rror/.test(m.text())) console.log('[strona]', m.text().slice(0, 400)); }); return p; }; return b; };
const W = [];
for (const co of (process.env.TYLKO ?? tylko).split(',')) {
  if ((ab === 'ab' && co === 'przed') || (ab === 'main' && co === 'po')) continue;
  const dist = co === 'po' ? process.env.DIST_PO : process.env.DIST_PRZED; if (!dist) continue;
  const g = await openGame(dist, `quality=${q}&weather=clear&crowd=off&traffic=off&models=off&look=full`, Number(godz), R);
  try {
    for (const n of kadry.split(',')) {
      const obraz = await shoot(g.page, kamera(n));
      if (ab === 'main') { writeFileSync(`${process.env.OUT}/${q}-${n}-main.png`, obraz); console.log(q, n, 'main'); } else if (ab === 'ab') {
        writeFileSync(`${process.env.OUT}/${q}-${n}-kafle.png`, obraz);
        const d = await g.page.evaluate(async () => {
          const s = window.__seki, kl = () => new Promise((ok) => requestAnimationFrame(() => ok())), czek = async (k) => { const o = s.frames(); while (s.frames() < o + k) await kl(); };
          const mats = window.__kamera.getScene().materials.filter((m) => m._vectors4?.neonEye), oko = mats[0]._vectors4.neonEye;
          const pix = async () => { await czek(2); const i = new Image(); i.src = await s.capture(); await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return [c.getImageData(0, 0, i.width, i.height).data, i.src]; };
          const por = (a, b) => { const h = {}; let sum = 0, mx = 0; for (const k of [1, 2, 3, 4, 8, 16]) h[k] = 0; for (let i = 0; i < a.length; i += 4) { const r = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += r; if (r > mx) mx = r; for (const k in h) if (r >= +k) h[k]++; } const N = a.length / 4; return { srednia: +(sum / N).toFixed(3), maks: mx, odsetek: Object.fromEntries(Object.entries(h).map(([k, v]) => [`>=${k}`, `${(100 * v / N).toFixed(2)}%`])) }; };
          const [a] = await pix(), [a2, ap] = await pix(), w = oko.w;
          for (const m of mats) m.setVector4('neonEye', { x: 0, y: 0, z: 0, w: 0 });
          const [b, bp] = await pix(); for (const m of mats) m.setVector4('neonEye', oko); const [a3] = await pix();
          const c2 = b.slice(); let ruch = 0; for (let i = 0; i < a.length; i += 4) { let m = 0; for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(a[i + k] - a2[i + k]), Math.abs(a2[i + k] - a3[i + k]), Math.abs(a[i + k] - a3[i + k])); if (m > 1) { ruch++; c2[i] = a2[i]; c2[i + 1] = a2[i + 1]; c2[i + 2] = a2[i + 2]; } }
          return { w, ruchome: `${(400 * ruch / a.length).toFixed(2)}%`, nieruchomeKafleWobecPetli: por(a2, c2), bp, ap };
        });
        for (const [k, o] of [['petla', 'bp'], ['kafle', 'ap']]) { writeFileSync(`${process.env.OUT}/${q}-${n}-${k}.png`, Buffer.from(d[o].split(',')[1], 'base64')); delete d[o]; }
        W.push({ q, n, ...d }); console.log(q, n, JSON.stringify(d));
      } else {
        const r = await g.page.evaluate(async (roz) => {
          const s = window.__seki, L = window.__L, kl = () => new Promise((ok) => requestAnimationFrame(() => ok())), czek = async (k) => { const o = s.frames(); while (s.frames() < o + k) await kl(); };
          const c = document.querySelector('canvas'); L.szukaj = [c.width, c.height]; await czek(2); L.wynik = {}; L.ile = {};
          for (const t of [1, 2]) { L.tryb = t; for (let i = 0; i < 6 && L.tryb; i++) await czek(1); L.tryb = 0; }
          const p = s.perf(); return { ...L.wynik, cel: L.cel !== null, pominiete: L.pominiete ?? 0, bledy: L.bledy, wywolania: p.drawCalls, trojkaty: p.activeTriangles };
        }, R);
        W.push({ q, co, n, ...r }); const [a, b] = [r[1]?.na ?? [], r[2]?.na ?? []];
        console.log(q, co, n, `mgla3D ${a[0]} kafle ${a[1]} sciany ${b[0]} ulica ${b[1]} wszystkie ${a[2]} fragmenty ${a[3]} | wywolania ${r.wywolania} trojkaty ${r.trojkaty} bledy ${r.bledy} pominiete ${r.pominiete} ${r[1]?.typ} maks ${r[1]?.maks}`);
      }
    }
  } finally { await g.stop(); }
}
writeFileSync(`${process.env.OUT}/${q}-${ab || 'licz'}-${kadry.split(',')[0]}.json`, JSON.stringify(W, null, 1));
