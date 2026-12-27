// Ta sama klatka, te same wejścia: każdy przebieg kreski i cienia narysowany programem „po” i programem „przed” (źródło wzięte z gry „przed”),
// bajty wyniku porównane, czas mierzony na przemian. Argumenty: parametry, rozmiar "1280x720".
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { openGame, shoot, setHour, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const [params, size, hours = '13,22', only = ''] = process.argv.slice(2);
const wh = size.split('x').map(Number);
const v = (x, y, z) => ({ x, y, z });
const cam = (eye, at, seki, fov = null) => ({ eye, at, fov, shift: 0, seki });
const SPOTS = {
  krakowskie: cam(v(266, 2.4, -81), v(300, 1.6, -81), { x: 270, z: -81, yaw: Math.PI / 2 }),
  rynek: cam(v(527, 2.4, -58), v(545, 2.2, -28), { x: 531, z: -53, yaw: 0.5 }),
  dach: cameraNamed('dach'),
};
const install = () => {
  if (window.__tusz) return;
  const P = WebGL2RenderingContext.prototype, draw = P.drawElements;
  const T = (window.__tusz = { old: {}, on: false, out: [], src: {}, log: null, stat: {}, rounds: 5 });
  const kinds = new WeakMap(), twins = new Map();
  const kindOf = (gl, p) => {
    if (kinds.has(p)) return kinds.get(p);
    let k = null;
    for (const s of gl.getAttachedShaders(p) ?? []) {
      const t = gl.getShaderSource(s) ?? '';
      if (gl.getShaderParameter(s, gl.SHADER_TYPE) !== gl.FRAGMENT_SHADER) continue;
      if (/float contactOcclusion\(/.test(t)) k = 'cien';
      else if (/uniform float inkStrength/.test(t)) k = 'kreska';
      else if (/float wsum/.test(t) && /uniform vec2 texel/.test(t)) k = 'rozmycie';
      if (k) T.src[k] = t;
    }
    kinds.set(p, k);
    return k;
  };
  const twin = (gl, p, text, tag) => {
    const key = tag; let by = twins.get(p); if (!by) twins.set(p, (by = {}));
    if (by[key]) return by[key];
    const q = gl.createProgram();
    for (const s of gl.getAttachedShaders(p)) {
      const type = gl.getShaderParameter(s, gl.SHADER_TYPE), n = gl.createShader(type);
      gl.shaderSource(n, type === gl.FRAGMENT_SHADER ? text : gl.getShaderSource(s)); gl.compileShader(n);
      if (!gl.getShaderParameter(n, gl.COMPILE_STATUS)) throw new Error(`${tag}: ${gl.getShaderInfoLog(n)}`);
      gl.attachShader(q, n);
    }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const a = gl.getActiveAttrib(p, i); gl.bindAttribLocation(q, gl.getAttribLocation(p, a.name), a.name); }
    gl.linkProgram(q);
    if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw new Error(`${tag}: ${gl.getProgramInfoLog(q)}`);
    return (by[key] = q);
  };
  const setters = { 0x1406: 'uniform1f', 0x8B50: 'uniform2fv', 0x8B51: 'uniform3fv', 0x8B52: 'uniform4fv', 0x1404: 'uniform1i', 0x8B5E: 'uniform1i' };
  const copy = (gl, p, q) => {
    for (let i = 0; i < gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(q, i), from = gl.getUniformLocation(p, u.name);
      if (!from) throw new Error(`brak uniformu ${u.name}`);
      gl[setters[u.type]](gl.getUniformLocation(q, u.name), gl.getUniform(p, from));
    }
  };
  const HEAD = '#version 300 es\nprecision highp float;\nin vec2 vUV;\nout vec4 o;\nuniform highp sampler2D textureSampler;\nuniform highp sampler2D depthSampler;\nuniform highp sampler2D normalSampler;\nuniform vec4 shadeParams;\nuniform vec3 upView;\nuniform vec2 texel;\nuniform vec4 lineParams;\n';
  // Co przebieg robi z pikselem: 0 niebo, 1 dalej niż zasięg, 2 bez cienia, 3 pełna droga.
  const STAT = {
    cien: HEAD + 'void main(){float d=texture(depthSampler,vUV).r; vec3 n=normalize(texture(normalSampler,vUV).xyz*2.0-1.0+1e-5); float f=smoothstep(0.6,0.85,dot(n,upView)); o=vec4((d<=0.0?0.0:d>=shadeParams.w?1.0:f<=0.0?2.0:3.0)/255.0,f<=0.0?0.0:1.0,0.0,1.0);}',
    rozmycie: HEAD + 'void main(){float d=texture(depthSampler,vUV).r; float s=0.0; for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=texture(textureSampler,vUV+(vec2(x,y)-1.5)*texel).r; o=vec4((d<=0.0?0.0:s<=0.0?2.0:3.0)/255.0,0.0,0.0,1.0);}',
    kreska: HEAD + 'void main(){float d=texture(depthSampler,vUV).r; float m=0.0; for(int y=0;y<2;y++)for(int x=0;x<2;x++)m=max(m,texture(textureSampler,vUV+(vec2(x,y)*2.0-1.0)*texel).r); float far=d>=lineParams.w?1.0:0.0; o=vec4((d<=0.0?0.0:1.0+far+(m>0.15?2.0:0.0))/255.0,0.0,0.0,1.0);}',
  };
  P.drawElements = function (...a) {
    const gl = this, p = gl.getParameter(gl.CURRENT_PROGRAM), k = p && (T.on || T.look) ? kindOf(gl, p) : null;
    if (T.log) T.log.push(k ?? 'rys');
    if (!k || !T.on || T.busy) return draw.apply(gl, a);
    T.busy = true;
    try {
      const vp = gl.getParameter(gl.VIEWPORT), [w, h] = [vp[2], vp[3]], one = new Uint8Array(4);
      const read = () => { const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
      const active = gl.getParameter(gl.ACTIVE_TEXTURE);
      const unit = gl.getUniform(p, gl.getUniformLocation(p, 'textureSampler') ?? gl.getUniformLocation(p, 'depthSampler'));
      const filter = (f) => { gl.activeTexture(gl.TEXTURE0 + unit); for (const n of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, n, f); };
      gl.activeTexture(gl.TEXTURE0 + unit); const own = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER);
      const q = twin(gl, p, T.old[k], 'przed');
      gl.useProgram(q); copy(gl, p, q);
      const po = () => { gl.useProgram(p); draw.apply(gl, a); };
      const przed = () => { if (k === 'rozmycie') filter(gl.NEAREST); gl.useProgram(q); draw.apply(gl, a); if (k === 'rozmycie') filter(own); };
      przed(); const A = read(); przed(); const A2 = read(); po(); const B = read();
      const channels = k === 'kreska' ? 4 : 1;
      let rozne = 0, max = 0, szum = 0, zera = 0;
      for (let i = 0; i < A.length; i += 4) { let d = 0, s = 0; for (let c = 0; c < channels; c++) { d = Math.max(d, Math.abs(A[i + c] - B[i + c])); s = Math.max(s, Math.abs(A[i + c] - A2[i + c])); } if (d) rozne++; if (s) szum++; if (d > max) max = d; if (!A[i]) zera++; }
      // Ten sam program „przed”, tylko z poziomem tekstury podanym wprost: to, co znaczy bez wartości nieokreślonej.
      const lod = twin(gl, p, T.old[k].replace(/texture\((\w+), ?([^;]*?)\)(\.r\b|\.rgb\b|\.a\b|\)|;)/g, 'textureLod($1, $2, 0.0)$3'), 'lod');
      gl.useProgram(lod); copy(gl, p, lod); if (k === 'rozmycie') filter(gl.NEAREST); draw.apply(gl, a); if (k === 'rozmycie') filter(own);
      const L = read(); let odLod = 0, przedOdLod = 0, maxLod = 0, dalej = 0;
      for (let i = 0; i < A.length; i += 4) { let d = 0, s = 0; for (let c = 0; c < channels; c++) { d = Math.max(d, Math.abs(L[i + c] - B[i + c])); s = Math.max(s, Math.abs(L[i + c] - A[i + c])); } if (d) odLod++; if (s) przedOdLod++; if (d > maxLod) maxLod = d; if (d > 20) dalej++; }
      const time = (f) => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); const t = performance.now(); f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); return performance.now() - t; };
      const t = { przed: [], po: [] };
      for (let i = 0; i < T.rounds; i++) for (const [n, f] of i % 2 ? [['po', po], ['przed', przed]] : [['przed', przed], ['po', po]]) t[n].push(time(f));
      // Ile pikseli idzie którą drogą.
      const s = twin(gl, p, STAT[k], 'licz'); gl.useProgram(s); copy(gl, p, s); if (k === 'rozmycie') filter(gl.NEAREST); draw.apply(gl, a); if (k === 'rozmycie') filter(own);
      const S = read(), udzial = {}; for (let i = 0; i < S.length; i += 4) udzial[S[i]] = (udzial[S[i]] ?? 0) + 1;
      for (const n in udzial) udzial[n] = +(udzial[n] / (w * h)).toFixed(4);
      // Cały łańcuch: „przed” od cienia do kreski na własnych celach, obok dwie propozycje (cień z poziomem wprost, rozmycie w połowie rozdzielczości).
      const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), M = (T.own ??= {});
      const into = (name, W, H, prog, from, f) => {
        const tex = gl.createTexture(), f2 = gl.createFramebuffer();
        gl.activeTexture(gl.TEXTURE0 + 15); const b15 = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
        for (const n of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, n, gl.NEAREST); for (const n of [10242, 10243]) gl.texParameteri(gl.TEXTURE_2D, n, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, b15);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, W, H);
        withInput(from, f, () => { gl.useProgram(prog); draw.apply(gl, a); });
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(...vp); gl.deleteFramebuffer(f2); M[name] = tex;
      };
      const withInput = (from, f, go) => {
        gl.activeTexture(gl.TEXTURE0 + unit); const was = gl.getParameter(gl.TEXTURE_BINDING_2D); if (from) gl.bindTexture(gl.TEXTURE_2D, from);
        const own = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER); if (f) filter(f); go(); if (f) filter(own); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, was);
      };
      const diff = (X, Y) => { let kazda = 0, ponad = 0, max = 0; for (let i = 0; i < X.length; i += 4) { const [r, g, b] = [X[i] - Y[i], X[i + 1] - Y[i + 1], X[i + 2] - Y[i + 2]]; if (!r && !g && !b) continue; kazda++; max = Math.max(max, Math.abs(r), Math.abs(g), Math.abs(b)); const y = r * 0.29889531 + g * 0.58662247 + b * 0.11448223, ii = r * 0.59597799 - g * 0.2741761 - b * 0.32180189, qq = r * 0.21147017 - g * 0.52261711 + b * 0.31114694; if (0.5053 * y * y + 0.299 * ii * ii + 0.1957 * qq * qq > 35215 * 0.04) ponad++; } return { kazda, ponad, max }; };
      let koniec = null, info = null;
      if (k === 'cien') {
        const e = gl.getExtension('EXT_texture_filter_anisotropic'), du = gl.getUniform(p, gl.getUniformLocation(p, 'depthSampler')); gl.activeTexture(gl.TEXTURE0 + du);
        info = { anizotropia: e && gl.getTexParameter(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT) };
        into('cienPrzed', w, h, q, null, 0); into('cienLod', w, h, lod, null, 0);
      } else if (k === 'rozmycie') {
        into('przed', w, h, q, M.cienPrzed, gl.NEAREST); into('lod', w, h, p, M.cienLod, gl.LINEAR); into('pol', w >> 1, h >> 1, q, null, gl.NEAREST);
      } else {
        const shot = (tex, prog) => { withInput(tex, 0, () => { gl.useProgram(prog); draw.apply(gl, a); }); return read(); };
        koniec = { przedPo: diff(shot(M.przed ?? null, q), B) };
        if (M.lod) { koniec.propozycjaPoziom = diff(shot(M.lod, p), B); koniec.propozycjaPol = diff(shot(M.pol, q), B); }
        for (const n in M) gl.deleteTexture(M[n]); T.own = null;
      }
      gl.useProgram(p); draw.apply(gl, a); gl.activeTexture(active);
      const med = (l) => +[...l].sort((x, y) => x - y)[l.length >> 1].toFixed(2);
      T.out.push({ k, w, h, rozne, max, szum, odLod, maxLod, dalej, przedOdLod, udzial, koniec, info, przed: med(t.przed), po: med(t.po), gl: gl.getError() });
    } catch (e) { T.out.push({ k, blad: String(e) }); draw.apply(gl, a); }
    T.busy = false;
  };
  const bind = P.bindFramebuffer; P.bindFramebuffer = function (t, f) { if (T.log && !T.busy) T.log.push(f ? 'cel' : 'ekran'); return bind.call(this, t, f); };
  const blit = P.blitFramebuffer; P.blitFramebuffer = function (...a) { if (T.log && !T.busy) T.log.push('kopia'); return blit.apply(this, a); };
};
const frames = (page, n) => page.evaluate(async (n) => { const s = window.__seki, f = s.frames(); while (s.frames() < f + n) await new Promise((r) => requestAnimationFrame(r)); }, n);
const result = { params, size, wyniki: [] };
const save = () => writeFileSync(join(process.env.OUT, 'wynik.json'), JSON.stringify(result, null, 1));

// Źródła „przed” prosto z gry „przed”.
const g0 = await openGame(process.env.DIST_PRZED, params, 22, [320, 180]);
await g0.page.evaluate(install);
await g0.page.evaluate(() => { window.__tusz.look = true; });
await frames(g0.page, 3);
const old = await g0.page.evaluate(() => window.__tusz.src);
await g0.stop();
result.programy = Object.fromEntries(Object.entries(old).map(([k, t]) => [k, t.length]));
save();

const g = await openGame(process.env.DIST_PO, params, Number(hours.split(',')[0]), wh);
await g.page.evaluate(install);
await g.page.evaluate((old) => { window.__tusz.old = old; }, old);
const p = await g.page.evaluate(() => window.__seki.state().player);
SPOTS.klinika = cam(v(p.x + 1.1, p.y + 1.6, p.z + 0.5), v(p.x, p.y + 1.35, p.z), { x: p.x, z: p.z, yaw: 1 }, 55);
SPOTS.klinika2 = cam(v(p.x - 0.8, p.y + 1.6, p.z - 1.1), v(p.x, p.y + 1.35, p.z), { x: p.x, z: p.z, yaw: 3.5 }, 55);
const list = hours.split(',').map(Number);
for (const hour of list) {
  if (hour !== list[0]) await setHour(g.page, hour);
  for (const [name, c] of Object.entries(SPOTS)) {
    if (only && !only.split(',').includes(name)) continue;
    const png = await shoot(g.page, c);
    writeFileSync(join(process.env.OUT, `${name}-${hour}.png`), png);
    const out = await g.page.evaluate(async () => {
      const T = window.__tusz, s = window.__seki, next = async (n) => { const f = s.frames(); while (s.frames() < f + n) await new Promise((r) => requestAnimationFrame(r)); };
      T.look = true; T.log = []; await next(2); const log = T.log; T.log = null; T.look = false;
      T.out = []; T.on = true; await next(1); T.on = false;
      const seen = new Set(); const out = T.out.filter((o) => !seen.has(o.k) && seen.add(o.k));
      const zwin = []; for (const e of log) { const l = zwin[zwin.length - 1]; if (l && l[0] === e) l[1]++; else zwin.push([e, 1]); }
      return { out, przebiegi: zwin.map(([e, n]) => (n > 1 ? `${e}x${n}` : e)).join(' ') };
    });
    result.wyniki.push({ name, hour, ...out }); save();
    console.log(name, hour, JSON.stringify(out.out));
  }
}
await g.stop();
