// v-tusz: łańcuch rozmycie+kreska z main (źródło z git) na tym samym cieniu co gra; policzone odczyty; symulacja lowp.
import { readFileSync, writeFileSync } from 'node:fs';
import { gra, kadr } from '../pm/lib.mjs';
const S = '/tmp/claude-0/s/999399459739/scratchpad';
const [par, W, H, godz, plik, tryb = 'wszystko'] = process.argv.slice(2);
const old = JSON.parse(readFileSync(`${S}/v-tusz-przed.json`)), neu = JSON.parse(readFileSync(`${S}/v-tusz-po.json`));
const painted = /full|kreska/.test(par);
const fix = (t, d) => '#version 300 es\n' + ['WEBGL2', ...d].map((x) => `#define ${x}\n`).join('') + t.replace(/varying/g, 'in').replace(/texture2D/g, 'texture').replace(/gl_FragColor/g, 'glFragColor').replace('precision highp float;', 'precision highp float;\nout vec4 glFragColor;');
const D = ['ENCODED_NORMALS', 'SHADED', ...(painted ? ['PAINTED_INK'] : [])];
// Licznik odczytów: każde texture/textureLod/texelFetch przez funkcję, która dolicza.
const licz = (t) => { const i = t.indexOf('out vec4 glFragColor;') + 21; let b = t.slice(i).replace(/\btextureLod\(/g, 'L_(').replace(/\btexelFetch\(/g, 'F_(').replace(/\btexture\(/g, 'T_(').replace(/void main\(void\)/, 'void main_()'); return t.slice(0, i) + '\nint R_=0;\nvec4 T_(sampler2D s, vec2 u){R_++;return texture(s,u);}\nvec4 L_(sampler2D s, vec2 u, float l){R_++;return textureLod(s,u,l);}\nvec4 F_(sampler2D s, ivec2 u, int l){R_++;return texelFetch(s,u,l);}\n' + b + '\nvoid main(){main_();glFragColor=vec4(float(R_)/255.0,0.0,0.0,1.0);}'; };
const P = {};
for (const k of ['cien', 'rozmycie', 'kreska']) { P[k + '0'] = fix(old[k], D); P[k + '1'] = fix(neu[k], D); P[k + '0L'] = licz(P[k + '0']); P[k + '1L'] = licz(P[k + '1']); }
// Karta z odczytem lowp: każdy z czterech rogów ucięty do 1/256 w dół; druga: ucięty do 1/64.
const ciecie = (q) => P.rozmycie1.replace(/textureLod\(textureSampler, (a|b|vec2\([^)]*\)), 0\.0\)\.r/g, `(floor(textureLod(textureSampler, $1, 0.0).r*${q}.0)/${q}.0)`);
P.lowp = ciecie(256); P.lowp64 = ciecie(64); P.lowp4 = ciecie(4);
if (P.lowp === P.rozmycie1) throw new Error('podmiana lowp');
P.przesun = P.rozmycie1.replace('(first + 1.0) / size', '(first + 1.05) / size').replace('(first + 3.0) / size', '(first + 2.95) / size');
P.bezPytania = P.rozmycie1.replace(/  if \(!anyShare\(\)\).*\n/, '');
for (const [b, z] of [[128, '- 1.0 / 512.0'], [256, '- 1.0 / 4096.0'], [512, '- 1.0 / 65536.0']]) P['b' + b] = P.rozmycie1.replace('floor(uv * vec2(size))', 'floor(uv * vec2(size) ' + z + ')');
if (P.b256 === P.rozmycie1 || P.bezPytania === P.rozmycie1) throw new Error('podmiana b');
const g = await gra(`${S}/pm/tusz/dist-po`, par, { w: +W, h: +H, godzina: +godz });
await g.page.evaluate(({ P, painted }) => {
  const pr = WebGL2RenderingContext.prototype, draw = pr.drawElements, T = (window.__v = { on: false, out: null, seq: null });
  const kinds = new WeakMap(), tw = new Map();
  const kind = (gl, p) => { if (!kinds.has(p)) { let k = null; for (const s of gl.getAttachedShaders(p) ?? []) { const t = gl.getShaderSource(s) ?? ''; if (gl.getShaderParameter(s, gl.SHADER_TYPE) !== gl.FRAGMENT_SHADER) continue; if (/float contactOcclusion\(/.test(t)) k = 'cien'; else if (/uniform float inkStrength/.test(t)) k = 'kreska'; else if (/float wsum/.test(t) && /uniform vec2 texel/.test(t)) k = 'rozmycie'; if (k === 'rozmycie') T.skrot = /texelFetch/.test(t); } kinds.set(p, k); } return kinds.get(p); };
  const twin = (gl, p, n) => { let m = tw.get(p); if (!m) tw.set(p, (m = {})); if (!m[n]) { const q = gl.createProgram(); for (const s of gl.getAttachedShaders(p)) { const t = gl.getShaderParameter(s, gl.SHADER_TYPE), c = gl.createShader(t); gl.shaderSource(c, t === gl.FRAGMENT_SHADER ? P[n] : gl.getShaderSource(s)); gl.compileShader(c); if (!gl.getShaderParameter(c, gl.COMPILE_STATUS)) throw new Error(n + gl.getShaderInfoLog(c)); gl.attachShader(q, c); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const a = gl.getActiveAttrib(p, i); gl.bindAttribLocation(q, gl.getAttribLocation(p, a.name), a.name); } gl.linkProgram(q); if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw new Error(n + gl.getProgramInfoLog(q)); m[n] = q; }
    const q = m[n]; gl.useProgram(q); const set = { 0x1406: 'uniform1f', 0x8B50: 'uniform2fv', 0x8B51: 'uniform3fv', 0x8B52: 'uniform4fv', 0x1404: 'uniform1i', 0x8B5E: 'uniform1i', 0x8B5C: 'uniformMatrix4fv' };
    for (let i = 0; i < gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(q, i), f = gl.getUniformLocation(p, u.name); if (!f) throw new Error('uniform ' + u.name + ' ' + n); const v = gl.getUniform(p, f), l = gl.getUniformLocation(q, u.name); u.type === 0x8B5C ? gl.uniformMatrix4fv(l, false, v) : gl[set[u.type]](l, v); } return q; };
  let blurs = null;
  pr.drawElements = function (...a) {
    const gl = this, p = (T.on || T.seq) && !T.busy ? gl.getParameter(gl.CURRENT_PROGRAM) : null, k = p && kind(gl, p);
    if (T.seq && !T.busy) T.seq.push(k ?? '.');
    if (!k || !T.on || T.busy) return draw.apply(gl, a);
    T.busy = true;
    try {
      const vp = [...gl.getParameter(gl.VIEWPORT)], w = vp[2], h = vp[3], act = gl.getParameter(gl.ACTIVE_TEXTURE), fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      const read = () => { const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
      const mean = (n) => { twin(gl, p, n); draw.apply(gl, a); const b = read(), hi = {}; let s = 0; for (let i = 0; i < b.length; i += 4) { s += b[i]; hi[b[i]] = (hi[b[i]] ?? 0) + 1; } for (const x in hi) hi[x] = +(hi[x] / (w * h)).toFixed(3); return { sr: +(s / (w * h)).toFixed(3), hi }; };
      const unit = gl.getUniform(p, gl.getUniformLocation(p, 'textureSampler') ?? gl.getUniformLocation(p, 'depthSampler'));
      const filt = (f) => { gl.activeTexture(gl.TEXTURE0 + unit); const was = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER); for (const n of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, n, f); return was; };
      const o = (T.out[k] = { w, h });
      if (k === 'cien') { if (!painted || 1) { o.przed = mean('cien0L'); o.po = mean('cien1L'); } }
      if (k === 'rozmycie') {
        const fmt = (gl.activeTexture(gl.TEXTURE0 + unit), gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER)); o.filtr = fmt; o.wrap = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S);
        const e = gl.getError(); if (e) o.blad0 = e;
        o.po = mean('rozmycie1L'); const was = filt(gl.NEAREST); o.przed = mean('rozmycie0L'); filt(was);
        blurs = {};
        for (const n of ['rozmycie0', 'lowp', 'przesun', 'bezPytania', 'b128', 'b256', 'b512']) {
          const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + 15); const b15 = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const x of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, x, gl.NEAREST); for (const x of [10242, 10243]) gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, b15);
          gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
          twin(gl, p, n); const was = n === 'rozmycie0' ? filt(gl.NEAREST) : 0; draw.apply(gl, a); if (was) filt(was); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.deleteFramebuffer(f); blurs[n] = t;
        }
      }
      if (k === 'kreska' && blurs) {
        o.przed = mean('kreska0L'); o.po = mean('kreska1L');
        gl.useProgram(p); draw.apply(gl, a); const B = read();
        const diff = (X, Y) => { const r = { inne: 0, max: 0, ponad05: 0, ponad1: 0, ponad2: 0, kol: {}, wie: {}, piks: [] }; for (let i = 0; i < X.length; i += 4) { const a = X[i] - Y[i], b = X[i + 1] - Y[i + 1], c = X[i + 2] - Y[i + 2]; if (!a && !b && !c) continue; r.inne++; r.max = Math.max(r.max, Math.abs(a), Math.abs(b), Math.abs(c)); const y = a * .29889531 + b * .58662247 + c * .11448223, q = a * .59597799 - b * .2741761 - c * .32180189, z = a * .21147017 - b * .52261711 + c * .31114694, d = .5053 * y * y + .299 * q * q + .1957 * z * z; if (d > 35215 * .0025) r.ponad05++; if (d > 35215 * .01) r.ponad1++; { const x = (i / 4) % w, yy = Math.floor(i / 4 / w); r.kol[x] = (r.kol[x] ?? 0) + 1; r.wie[yy] = (r.wie[yy] ?? 0) + 1; if (d > 35215 * .04) { r.ponad2++; if (r.piks.length < 40) r.piks.push([x, h - 1 - yy, ...X.slice(i, i + 3), ...Y.slice(i, i + 3)]); } } } const top = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4).map((e) => e.join(':')).join(' '); r.kol = top(r.kol); r.wie = top(r.wie); return r; };
        const shot = (tex, n) => { gl.activeTexture(gl.TEXTURE0 + unit); const was = gl.getParameter(gl.TEXTURE_BINDING_2D); if (tex) gl.bindTexture(gl.TEXTURE_2D, tex); n ? twin(gl, p, n) : gl.useProgram(p); draw.apply(gl, a); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, was); return read(); };
        const A = shot(blurs.rozmycie0, 'kreska0'); o.mainPo = diff(A, B); o.mainMain = diff(A, shot(blurs.rozmycie0, 'kreska0'));
        for (const n of ['lowp', 'przesun', 'bezPytania', 'b128', 'b256', 'b512']) { const Z = shot(blurs[n], null); o[n] = diff(Z, B); o[n + '_main'] = diff(A, Z); }
        for (const n in blurs) gl.deleteTexture(blurs[n]); blurs = null;
      }
      gl.useProgram(p); draw.apply(gl, a); gl.activeTexture(act); const e = gl.getError(); if (e) o.gl = e;
    } catch (e) { T.out['blad_' + k] = String(e).slice(0, 300); gl.useProgram(p); draw.apply(gl, a); }
    T.busy = false;
  };
}, { P, painted });
const v = (x, y, z) => ({ x, y, z });
const K = {
  zasieg: { oko: v(300, 45, -130), cel: v(300, 0, -81), seki: v(300, 0, -81) },
  zasieg2: { oko: v(500, 30, -90), cel: v(530, 0, -45), seki: v(530, 0, -45) },
  niebo: { oko: v(330, 1.7, -83), cel: v(345, 16, -80), seki: v(326, 0, -83) },
  niebo2: { oko: v(535, 1.7, -50), cel: v(560, 16, -30), seki: v(532, 0, -52) },
  ziemia: { oko: v(320, 1.0, -84), cel: v(323, 0, -82), seki: v(322, 0, -82) },
};
for (let i = 0; i < 10; i++) { const x = 290 + i * 0.9, a = 0.25 * i; K['ruch' + i] = { oko: v(x, 2.2 + 0.1 * i, -82.3), cel: v(x + 10 * Math.cos(a), 0.4, -82.3 + 10 * Math.sin(a)), seki: v(x + 3 * Math.cos(a), 0, -82.3 + 3 * Math.sin(a)) }; }
const wyn = [];
const zmierz = async (n) => { const o = await g.page.evaluate(async () => { const T = window.__v, s = window.__seki, nx = async (n) => { const f = s.frames(); while (s.frames() < f + n) await new Promise((r) => requestAnimationFrame(r)); }; T.seq = []; await nx(1); const seq = T.seq.filter((x) => x !== '.'); T.seq = null; T.out = {}; T.on = true; await nx(1); T.on = false; return { ...T.out, seq, skrot: T.skrot }; }); wyn.push({ n, ...o }); writeFileSync(plik, JSON.stringify(wyn)); const r = o.kreska ?? {}; const kr = (d) => d && [d.inne, d.max, d.ponad05, d.ponad1, d.ponad2].join('/'); console.log(n, `${W}x${H}`, godz, 'main/po', kr(r.mainPo), 'kol', r.mainPo?.kol, 'wie', r.mainPo?.wie, JSON.stringify(r.mainPo?.piks.slice(0, 4)), 'main/main', kr(r.mainMain), 'lowp', kr(r.lowp), 'bezPyt/po', kr(r.bezPytania), 'main/b128,256,512', kr(r.b128_main), kr(r.b256_main), kr(r.b512_main), 'odczyty cien', o.cien?.przed?.sr, o.cien?.po?.sr, 'rozm', o.rozmycie?.przed?.sr, o.rozmycie?.po?.sr, 'kr', r.przed?.sr, r.po?.sr, o.seq.join(), o.skrot, [o.blad_cien, o.blad_rozmycie, o.blad_kreska].filter(Boolean).join('|'), o.rozmycie?.filtr, o.rozmycie?.wrap, r.gl ?? ''); };
try {
  const lista = tryb === 'wszystko' ? Object.keys(K) : tryb.split(',');
  for (const n of lista) { if (!K[n]) continue; await kadr(g.page, K[n], `${S}/v-tusz/${plik.split('/').pop().replace('.json', '')}-${n}.png`); await zmierz(n); }
  if (tryb.includes('okno')) {
    await g.page.setViewportSize({ width: 901, height: 507 }); await g.page.waitForTimeout(1500); await zmierz('po zmianie okna 901x507');
    await g.page.setViewportSize({ width: 507, height: 901 }); await g.page.waitForTimeout(1500); await zmierz('pion 507x901');
    await g.page.setViewportSize({ width: +W, height: +H }); await g.page.waitForTimeout(1500); await zmierz('powrót');
  }
} finally { await g.stop(); }
