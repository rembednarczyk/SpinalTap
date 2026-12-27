// Ta sama klatka, te same wejścia: każdy przebieg kreski i cienia narysowany programem „po” i programem „przed” (źródło wzięte z gry „przed”),
// bajty wyniku porównane, czas mierzony na przemian. Argumenty: parametry, rozmiar "1280x720".
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { openGame, shoot, setHour, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const [params, size] = process.argv.slice(2);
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
      if (k === 'cien') T.cien = B;
      if (k === 'rozmycie') {
        const du = gl.getUniform(p, gl.getUniformLocation(p, 'depthSampler')), info = {};
        for (const [n, u] of [['share', unit], ['depth', du]]) { gl.activeTexture(gl.TEXTURE0 + u); const tx = gl.getParameter(gl.TEXTURE_BINDING_2D); info[n] = { u, min: gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER), mag: gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER), ws: gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S), w: gl.getTexLevelParameter?.(gl.TEXTURE_2D, 0, 0x1000), smp: String(gl.getParameter(gl.SAMPLER_BINDING)) };
          const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), f2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
          if (n === 'depth') { T.depth = new Float32Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, T.depth); } else { T.share = new Uint8Array((w >> 1) * (h >> 1) * 4); gl.readPixels(0, 0, w >> 1, h >> 1, gl.RGBA, gl.UNSIGNED_BYTE, T.share); }
          info[n].err = gl.getError(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.deleteFramebuffer(f2); }
        info.texel = [...gl.getUniform(p, gl.getUniformLocation(p, 'texel'))]; info.texelQ = [...gl.getUniform(q, gl.getUniformLocation(q, 'texel'))]; info.scale = gl.getUniformLocation(p, 'scale') && [...gl.getUniform(p, gl.getUniformLocation(p, 'scale'))];
        info.blend = gl.isEnabled(gl.BLEND); info.vp = [...vp];
        let sameShare = 0; for (let i = 0; i < T.share.length; i += 4) if (T.share[i] !== T.cien[i]) sameShare++; info.sameShare = sameShare;
        const hw = w >> 1, hh = h >> 1, D = (x, y) => T.depth[(Math.min(Math.max(y, 0), h - 1) * w + Math.min(Math.max(x, 0), w - 1)) * 4], S = (x, y) => T.share[(Math.min(Math.max(y, 0), hh - 1) * hw + Math.min(Math.max(x, 0), hw - 1)) * 4];
        let ra = 0, rb = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = D(x, y); let s = 0, ws = 0; if (d > 0) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const sd = D(x + 2 * i - 3, y + 2 * j - 3), W = Math.exp(-Math.abs(sd - d) / (0.03 * d + 1e-3)); s += S(Math.floor((x + 0.5) / 2 + i - 1.5), Math.floor((y + 0.5) / 2 + j - 1.5)) * W; ws += W; } const v = ws ? s / Math.max(ws, 1e-4) : 0, o = (y * w + x) * 4; if (Math.abs(A[o] - v) > 1.01) ra++; if (Math.abs(B[o] - v) > 1.01) rb++; }
        const ideal = new Float32Array(w * h); { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = D(x, y); let s = 0, ws = 0; if (d > 0) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const sd = D(x + 2 * i - 3, y + 2 * j - 3), W = Math.exp(-Math.abs(sd - d) / (0.03 * d + 1e-3)); s += S(Math.floor((x + 0.5) / 2 + i - 1.5), Math.floor((y + 0.5) / 2 + j - 1.5)) * W; ws += W; } ideal[y * w + x] = ws ? s / Math.max(ws, 1e-4) : 0; } }
        info.proby = {};
        const N = T.src.rozmycie, F = N.replace(/if \(!anyShare\(\)\)/, 'if (false)'), O = F.replace(/return texelFetch[^;]*;/, 'return texture(textureSampler, uv).r;');
        for (const [n, text, f] of [['stary nearest', O, 9728], ['nowy linear', N, 9729], ['nowy bez pytania', F, 9729], ['nowy Lod0 wszedzie', N.replace(/texture\(/g, 'textureLod(').replace(/(textureLod\(\w+, (?:\w+|vec2\([^)]*\)))\)/g, '$1, 0.0)'), 9729], ['nowy Lod0 glebia', N.replace(/texture\(depthSampler, (\w+)\)/g, 'textureLod(depthSampler, $1, 0.0)'), 9729], ['nowy Lod0 pytanie', N.replace(/texture\(textureSampler, (\w+|vec2\([^)]*\))\)/g, 'textureLod(textureSampler, $1, 0.0)'), 9729]]) {
          const z = twin(gl, p, text, n); gl.useProgram(z); copy(gl, p, z); gl.activeTexture(gl.TEXTURE0 + unit); for (const m of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, m, f); draw.apply(gl, a); const Z = read(); for (const m of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, m, own);
          let r = 0; const ex = []; for (let i = 0; i < w * h; i++) { const x = i % w, y = Math.floor(i / w), want = D(x, y) <= 0 ? 0 : n === 'sama glebia' ? Math.min(255, D(x - 1, y - 1) * 2.55) : n === 'sam udzial' ? S(Math.floor((x + 0.5) / 2 - 0.5), Math.floor((y + 0.5) / 2 - 0.5)) : ideal[i]; if (Math.abs(Z[i * 4] - want) > 1.01) { r++; if (ex.length < 4) ex.push([x, y, Z[i * 4], +want.toFixed(1)]); } } info.proby[n] = [r, ex]; if (n === 'stary nearest') T.O = Z; else { let q2 = 0, m2 = 0; for (let i = 0; i < Z.length; i += 4) if (Z[i] !== T.O[i]) { q2++; m2 = Math.max(m2, Math.abs(Z[i] - T.O[i])); } info.proby[n].push(['od starego', q2, m2]); } }
        info.zleA = ra; info.poz = info.proby['nowy linear'][1].map(([x, y]) => ({ x, y, d: [-3,-1,0,1,3].map((j) => [-3,-1,0,1,3].map((i) => +D(x + i, y + j).toFixed(2))), s: [0,1,2,3].map((j) => [0,1,2,3].map((i) => S(Math.floor((x + 0.5) / 2 + i - 1.5), Math.floor((y + 0.5) / 2 + j - 1.5)))) })); info.zleB = rb; T.info = info;
      }
      const channels = k === 'kreska' ? 4 : 1;
      let rozne = 0, max = 0, szum = 0, zera = 0;
      for (let i = 0; i < A.length; i += 4) { let d = 0, s = 0; for (let c = 0; c < channels; c++) { d = Math.max(d, Math.abs(A[i + c] - B[i + c])); s = Math.max(s, Math.abs(A[i + c] - A2[i + c])); } if (d) { rozne++; if (k === 'rozmycie' && T.ex.length < 40 && rozne % 20 === 1) { const px = (i / 4) % w, py = Math.floor(i / 4 / w), hw = w >> 1, x0 = (px >> 1) - 3, y0 = (py >> 1) - 3, s = []; for (let y = 0; y < 7; y++) s.push(Array.from({ length: 7 }, (_, x) => T.cien[((y0 + y) * hw + x0 + x) * 4])); T.ex.push({ px, py, a: A[i], b: B[i], s, own, f: T.f }); } } if (s) szum++; if (d > max) max = d; if (!A[i]) zera++; }
      const time = (f) => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); const t = performance.now(); f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); return performance.now() - t; };
      const t = { przed: [], po: [] };
      for (let i = 0; i < T.rounds; i++) for (const [n, f] of i % 2 ? [['po', po], ['przed', przed]] : [['przed', przed], ['po', po]]) t[n].push(time(f));
      // Ile pikseli idzie którą drogą.
      const s = twin(gl, p, STAT[k], 'licz'); gl.useProgram(s); copy(gl, p, s); if (k === 'rozmycie') filter(gl.NEAREST); draw.apply(gl, a); if (k === 'rozmycie') filter(own);
      const S = read(), udzial = {}; for (let i = 0; i < S.length; i += 4) udzial[S[i]] = (udzial[S[i]] ?? 0) + 1;
      for (const n in udzial) udzial[n] = +(udzial[n] / (w * h)).toFixed(4);
      // Propozycja: rozmycie w połowie rozdzielczości (o ile zmienia obraz).
      let pol = null;
      if (k === 'rozmycie') {
        const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), tex = gl.createTexture(), f2 = gl.createFramebuffer(), [hw, hh] = [w >> 1, h >> 1];
        gl.activeTexture(gl.TEXTURE0 + 15); const b15 = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, hw, hh);
        for (const n of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, n, gl.NEAREST);
        for (const n of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, n, gl.CLAMP_TO_EDGE);
        gl.bindTexture(gl.TEXTURE_2D, b15);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, hw, hh);
        filter(gl.NEAREST); gl.useProgram(q); draw.apply(gl, a); filter(own);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(...vp); T.half = tex;
      } else if (k === 'kreska' && T.half) {
        gl.activeTexture(gl.TEXTURE0 + unit); const was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, T.half);
        gl.useProgram(q); draw.apply(gl, a); const H = read(); gl.bindTexture(gl.TEXTURE_2D, was); gl.deleteTexture(T.half); T.half = null;
        pol = { rozne: 0, ponad: 0 };
        for (let i = 0; i < A.length; i += 4) { let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(A[i + c] - H[i + c])); if (d) pol.rozne++; if (d > 20) pol.ponad++; }
      }
      gl.useProgram(p); draw.apply(gl, a); gl.activeTexture(active);
      const med = (l) => +[...l].sort((x, y) => x - y)[l.length >> 1].toFixed(2);
      T.out.push({ k, w, h, rozne, max, szum, zera, udzial, pol, przed: med(t.przed), po: med(t.po), gl: gl.getError() });
    } catch (e) { T.out.push({ k, blad: String(e) }); draw.apply(gl, a); }
    T.busy = false;
  };
  const bind = P.bindFramebuffer; P.bindFramebuffer = function (t, f) { if (T.log && !T.busy) T.log.push(f ? 'cel' : 'ekran'); return bind.call(this, t, f); };
  const blit = P.blitFramebuffer; P.blitFramebuffer = function (...a) { if (T.log && !T.busy) T.log.push('kopia'); return blit.apply(this, a); };
};
const frames = (page, n) => page.evaluate(async (n) => { const s = window.__seki, f = s.frames(); while (s.frames() < f + n) await new Promise((r) => requestAnimationFrame(r)); }, n);
const result = { params, size, wyniki: [] };
const save = () => writeFileSync(join(process.env.OUT, 'wynik.json'), JSON.stringify(result, null, 1));


const g = await openGame(process.env.DIST_PO, params, 13, wh);
await g.page.evaluate(install);
await shoot(g.page, SPOTS.krakowskie);
const r = await g.page.evaluate(async () => {
  const T = window.__tusz, next = async (n) => { const s = window.__seki, f = s.frames(); while (s.frames() < f + n) await new Promise((r) => requestAnimationFrame(r)); };
  T.look = true; await next(2);
  const src = { ...T.src }; T.old = { ...src, rozmycie: src.rozmycie.replace('#ifdef WEBGL2', '#if 0') };
  T.ex = []; T.out = []; T.on = true; await next(1); T.on = false; return { src: src.rozmycie, out: T.out, ex: T.info };
});
console.log(JSON.stringify(r.out)); console.log(JSON.stringify(r.ex));
await g.stop();
