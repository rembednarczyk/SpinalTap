// odtworz.mjs <katalog wejść> <kadry> <opcje json> : puszcza przebieg kreski na zapisanych wejściach.
// {A: srcDir, B: srcDir, licz: true, czas: n, etap: 'kreska'}
import { readFileSync, existsSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
import { zrodlo } from './zrodlo.mjs';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const [wej, lista, opt = '{}'] = process.argv.slice(2), O = { etap: 'kreska', ...JSON.parse(opt) };
const PLIK = { kreska: ['npr/line-art.ts', 'LINE_ART_FRAGMENT'], 'cien-rozmycie': ['npr/contact-shade.ts', 'CONTACT_BLUR_FRAGMENT'], 'mokro-slad': ['npr/wet-mirror.ts', 'wetTraceFragment'], 'mokro-mix': ['npr/wet-mirror.ts', 'WET_MIX_FRAGMENT'] }[O.etap];
const MOKRO = O.etap.startsWith('mokro'); const siatka = (s) => s.replace(/uniform highp sampler3D neonField;/, 'vec4 SIATKA(vec3 v) { return vec4(fract(v * 7.0), 0.5); }').replace(/texture\(neonField,/g, 'SIATKA(').replace('precision highp sampler3D;', '');
const src = async (d) => { const x = (await zrodlo(d, PLIK[0], [PLIK[1]]))[PLIK[1]]; return typeof x === 'function' ? siatka(x('high', true)) : x; };
const A = await src(O.A), B = O.B ? await src(O.B) : null;
const maska = async (d) => { try { const m = await zrodlo(d, 'npr/ink-reach.ts', ['INK_FLAT_FRAGMENT', 'INK_REACH_FRAGMENT', 'INK_TILE']); return [m.INK_FLAT_FRAGMENT, m.INK_REACH_FRAGMENT, m.INK_TILE]; } catch { return null; } };
const M = { A: await maska(O.A), B: O.B ? await maska(O.B) : null };
const conv = (s, head) => head + (O.lod ? "#define texture(s, u) textureLod(s, u, 0.0)\n" : "") + 'out highp vec4 glFragColor;\n' + s.replace(/precision highp float;/, '').replace(/texture2D\(/g, 'texture(').replace(/varying /g, 'in ').replace(/gl_FragColor/g, 'glFragColor');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage(); page.on('console', (m) => /GPU stall/.test(m.text()) || console.log(m.text())); page.on('pageerror', (e) => console.log('ERR', e.message));
await page.evaluate(() => {
  const c = document.createElement('canvas'), gl = (globalThis.gl = c.getContext('webgl2', { antialias: false }));
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_texture_filter_anisotropic');
  const bytes = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  globalThis.nowy = (rec) => {
    globalThis.REC = rec; for (const t of Object.values(globalThis.TEX ?? {})) gl.deleteTexture(t); globalThis.TEX = {}; globalThis.PIX = {};
    for (const [n, t] of Object.entries(rec.textures)) {
      const x = gl.createTexture(), [w, h, f] = t.dims; gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const d = bytes(t.data);
      if (t.as === 'rgb10a2') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, w, h, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, new Uint32Array(d.buffer));
      else if (t.as === 'r32f') gl.texImage2D(gl.TEXTURE_2D, 0, rec.pol ? gl.R16F : gl.R32F, w, h, 0, gl.RED, gl.FLOAT, new Float32Array(d.buffer));
      else if (t.as === 'rgba32f') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, new Float32Array(d.buffer));
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      for (const q of ['TEXTURE_MIN_FILTER', 'TEXTURE_MAG_FILTER', 'TEXTURE_WRAP_S', 'TEXTURE_WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl[q], t.par[q]);
      gl.texParameterf(gl.TEXTURE_2D, 0x84fe, t.par.aniso); TEX[n] = x; if (gl.getError()) console.log('tex err', n);
    }
    const [, , w, h] = rec.viewport; globalThis.FB?.t && gl.deleteTexture(FB.t); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); globalThis.FB = { t, w, h }; gl.viewport(0, 0, w, h);
    globalThis.OUT = bytes(rec.out);
  };
  const PROG = new Map();
  const prog = (fs) => { if (PROG.has(fs)) return PROG.get(fs); const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, REC.vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.log('COMPILE', gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.log('LINK', gl.getProgramInfoLog(p)); PROG.set(fs, p); return p; };
  globalThis.maska = ([flat, reach, kafel, lf, lr], razy = 1) => {
    const U = REC.uniforms, len = (v) => Math.hypot(...v), dot = (a, b) => a.reduce((q, x, i) => q + x * b[i], 0);
    const [a, u, m] = [U.inkAcross.v, U.inkUp.v, U.inkMiddle.v], au = a.map((x) => x / len(a)), uu = u.map((x) => x / len(u)), sx = 1 / len(a), sy = 1 / len(u);
    const fwd = m.map((x, i) => x - dot(m, au) * au[i] - dot(m, uu) * uu[i]);
    const [w, h] = [Math.floor(FB.w / kafel), Math.floor(FB.h / kafel)];
    const full0 = FB; globalThis.EXTRA = { lens: [sx, sy, -dot(m, au) * sx, -dot(m, uu) * sy], upView: [au[1], uu[1], fwd[1]], tiles: [w, h], shares: [Math.floor(full0.w / 2), Math.floor(full0.h / 2)], wide: [REC.uniforms.lineParams.v[0] > 1 ? 1 : 0], limits: ((w, p) => { const s = w ? 6 : 4, o = p ? 1 / 14 : 1 / (4 * s); return [0.0576 / s, o, 27.8 * (w ? 24 : 10) / (1 - 2 * s * o)]; })(REC.uniforms.lineParams.v[0] > 1, REC.pol) };
    const full = FB, cel = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, w, h, b }; };
    const old = gl.getParameter(gl.FRAMEBUFFER_BINDING), input = TEX.textureSampler;
    const F = cel(gl.LINEAR); globalThis.FL = F; globalThis.FB = F; gl.viewport(0, 0, w, h); const suma = (p) => { let n = 0; for (let i = 0; i < p.length; i += 4) n += p[i] + p[i + 1] + p[i + 2]; return n; }; let odcz = lf ? suma(puść(lf).o) : 0; const r1 = puść(flat, razy), p1 = r1.o; TEX.textureSampler = F.t; const Rr = cel(gl.NEAREST); globalThis.FB = Rr; if (lr) odcz += suma(puść(lr).o); const r2 = puść(reach, razy), p2 = r2.o; globalThis.KL = { w, h, p1, p2, kafel };
    TEX.textureSampler = input; TEX.reachSampler = Rr.t; globalThis.FB = full; gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.viewport(0, 0, full.w, full.h);
    const ile = (p, c, v) => { let n = 0; for (let i = c; i < p.length; i += 4) if (p[i] >= v) n++; return +(400 * n / p.length).toFixed(1); };
    return { ms: +(r1.ms + r2.ms).toFixed(1), odczyty: +(odcz / (full.w * full.h)).toFixed(2), plaskie: ile(p1, 0, 255), sciany: ile(p1, 1, 255), zasieg4: ile(p2, 0, 127), zasieg8: ile(p2, 0, 255), scian4: ile(p2, 1, 127), scian: ile(p2, 1, 255), spokoj: ile(p1, 2, 255), spok8: ile(p2, 2, 255) };
  };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([1, 1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1]), gl.STATIC_DRAW);
  globalThis.puść = (fs, razy = 1) => {
    const p = prog(fs); gl.useProgram(p); let u = 0; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), base = a.name.replace('[0]', ''), loc = gl.getUniformLocation(p, a.name);
      if (a.type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, TEX[base]); if (!TEX[base]) console.log('brak', base); gl.uniform1i(loc, u++); continue; }
      const v = REC.uniforms[base]?.v; if (!v) { if (!globalThis.EXTRA?.[base]) console.log('brak uniformu', base); }
      const w = v ?? globalThis.EXTRA?.[base] ?? [0, 0, 0, 0]; const set = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[a.type]; if (set) gl[set](loc, w); else gl.uniformMatrix4fv(loc, false, w); }
    const at = gl.getAttribLocation(p, 'position'); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const o = new Uint8Array(FB.w * FB.h * 4); const ts = [];
    for (let i = 0; i < razy; i++) { gl.clearColor(0.3, 0.7, 0.1, 0.2); gl.clear(gl.COLOR_BUFFER_BIT); const t0 = performance.now(); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.readPixels(0, 0, FB.w, FB.h, gl.RGBA, gl.UNSIGNED_BYTE, o); ts.push(performance.now() - t0); }
    ts.sort((a, b) => a - b); return { o, ms: ts[ts.length >> 1] };
  };
  globalThis.roz = (a, b) => { let n = 0, m = 0, n1 = 0; const gdzie = []; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3])); if (d) { n++; if (d > 1) n1++; if (d > m) m = d; if (gdzie.length < 12) gdzie.push(`${(i / 4) % FB.w},${(i / 4 / FB.w) | 0}:${d}`); } } return { inne: n, ponad1: n1, najw: m, gdzie: gdzie.join(' ') }; };
});
const licz = (s) => {
  // every texture read goes through a counting wrapper
  const names = ['depthSampler', 'normalSampler', 'colorSampler', 'textureSampler', 'reachSampler', 'sceneSampler', 'smallSampler'].filter((n) => new RegExp(`uniform sampler2D ${n};`).test(s));
  const kan = { depthSampler: 0, normalSampler: 1 };
  let t = s.replace(/void main\(void\)/, 'void main0(void)').replace(/uniform sampler2D \w+;/g, '');
  for (const n of names) t = t.replaceAll(`textureLod(${n},`, `L_${n}(`).replaceAll(`texelFetch(${n},`, `F_${n}(`).replaceAll(`textureGrad(${n},`, `G_${n}(`).replaceAll(`texture(${n},`, `T_${n}(`);
  const decl = 'vec4 LICZ = vec4(0.0);\n' + names.map((n) => { const c = `LICZ[${kan[n] ?? 2}] += 1.0;`; return `uniform sampler2D ${n};\nvec4 T_${n}(vec2 uv) { ${c} return texture(${n}, uv); }\nvec4 L_${n}(vec2 uv, float l) { ${c} return textureLod(${n}, uv, l); }\nvec4 G_${n}(vec2 uv, vec2 a, vec2 b) { ${c} return textureGrad(${n}, uv, a, b); }\nvec4 F_${n}(ivec2 uv, int l) { ${c} return texelFetch(${n}, uv, l); }\n`; }).join('');
  t = t.replace('vec4 SIATKA(vec3 v) {', 'vec4 SIATKA(vec3 v) { LICZ[1] += 1.0;');
  return t.replace('in vec2 vUV;', `in vec2 vUV;\n${decl}`) + '\nvoid main(void) { main0(); glFragColor = LICZ / 255.0; }\n';
};
// 0 niebo, 1 świat bez kreski, 2 świat z kreską, 3 postać, 4 światło
const rodzaj = (s) => s.replace(/void main\(void\)/, 'float RODZ = 0.0;\nvoid main0(void)').replace(/vec3 paintedInk\(/, 'float RODZAJ = 0.0;\nvec3 paintedInk(')
  .replace(/float beside = /, 'RODZAJ = kind > 1.5 ? 4.0 : kind > 0.5 ? 3.0 : 1.0;\n  float beside = ').replace(/return mix\(shaded, mix\(dark, airColor, air\), line \* inkStrength\);/, 'if (line > 0.0) RODZAJ = 2.0;\n  return shaded;')
  + '\nvoid main(void) { main0(); glFragColor = vec4(RODZAJ / 255.0, 0.0, 0.0, 1.0); }\n';
const head0 = (s) => s.slice(0, s.indexOf('in vec2 vUV'));
for (const n of lista.split(',')) {
  const f = (x) => `${wej}/${n}/${O.etap}.${x}`; if (!existsSync(f('json'))) { console.log('brak', n); continue; }
  const rec = JSON.parse(readFileSync(f('json'))); for (const t of Object.keys(rec.textures)) rec.textures[t].data = gunzipSync(readFileSync(f(`${t}.gz`))).toString('base64'); rec.out = gunzipSync(readFileSync(f('out.gz'))).toString('base64'); rec.pol = !!O.pol;
  let reach0 = null;
  const cale = { textures: rec.textures, out: rec.out, vp: rec.viewport, un: rec.uniforms };
  for (const [cx, cy, cw, ch, stp, pol] of O.wyc ?? [[0, 0, 0, 0, 0, 0]]) {
  if (O.wyc) {
    const [W0, H0] = [cale.vp[2], cale.vp[3]], w1 = cw || W0, h1 = ch || H0;
    const tnij = (b64, w, bpp, x0, y0, w2, h2) => { const s = Buffer.from(b64, 'base64'), o = Buffer.alloc(w2 * h2 * bpp); for (let y = 0; y < h2; y++) s.copy(o, y * w2 * bpp, ((y + y0) * w + x0) * bpp, ((y + y0) * w + x0 + w2) * bpp); return o.toString('base64'); };
    rec.textures = Object.fromEntries(Object.entries(cale.textures).filter(([k]) => k !== 'reachSampler').map(([k, t]) => { const [w, h, f] = t.dims; if (w !== W0 || h !== H0) throw new Error('dims ' + k); return [k, { ...t, dims: [w1, h1, f], data: tnij(t.data, w, t.as === 'rgba32f' ? 16 : 4, cx, cy, w1, h1) }]; }));
    rec.out = tnij(cale.out, W0, 4, cx, cy, w1, h1); rec.viewport = [0, 0, w1, h1]; rec.pol = !!pol;
    const u = structuredClone(cale.un); for (const k of ["tiles", "lens", "shares", "wide", "limits", "upView"]) delete u[k]; const ox = (cx + w1 / 2) / (W0 / 2) - 1, oy = (cy + h1 / 2) / (H0 / 2) - 1;
    u.inkMiddle.v = u.inkMiddle.v.map((m, i) => m + u.inkAcross.v[i] * ox + u.inkUp.v[i] * oy); u.inkAcross.v = u.inkAcross.v.map((a) => a * w1 / W0); u.inkUp.v = u.inkUp.v.map((a) => a * h1 / H0);
    u.texel.v = [1 / w1, 1 / h1]; if (stp) u.lineParams.v = [stp, ...u.lineParams.v.slice(1)]; rec.uniforms = u;
    console.log(n, 'wycinek', [cx, cy, w1, h1].join(), 'krok', u.lineParams.v[0], 'pol', pol);
  }
  if (O.etap === 'cien-rozmycie') { const g = (x) => `${wej}/${n}/kreska.${x}`, k = JSON.parse(readFileSync(g('json'))); for (const t of Object.keys(k.textures)) k.textures[t].data = gunzipSync(readFileSync(g(`${t}.gz`))).toString('base64'); k.out = gunzipSync(readFileSync(g('out.gz'))).toString('base64'); const m = M.B, h = k.src.slice(0, k.src.indexOf('in vec2 vUV')); await page.evaluate((r) => nowy(r), k); await page.evaluate(([m]) => { maska(m); globalThis.RR = TEX.reachSampler; delete TEX.reachSampler; }, [[conv(m[0], h), conv(m[1], h), m[2]]]); }
  await page.evaluate((r) => nowy(r), rec);
  if (O.etap === 'cien-rozmycie') await page.evaluate(() => { TEX.reachSampler = RR; });
  const head = rec.src.slice(0, rec.src.indexOf('in vec2 vUV')) + (O.etap === 'cien-rozmycie' ? '#define PAINTED_INK\n' : ''), W = { ...(O.etap === 'mokro-slad' ? {} : { ...(O.zapis ? { zapis: rec.src } : {}) }), A: conv(A, head), ...(B ? { B: conv(B, head) } : {}) };
  const mm = {}; if (O.etap === 'kreska') for (const k of B ? ['A', 'B'] : ['A']) { const mk = M[k]; mm[k] = [conv(mk[0], head0(rec.src)), conv(mk[1], head0(rec.src)), mk[2], ...(O.licz ? [licz(conv(mk[0], head0(rec.src))), licz(conv(mk[1], head0(rec.src)))] : [])]; if (O.licz || O.czas) { const x = await page.evaluate(([m, c]) => { delete TEX.reachSampler; return maska(m, c); }, [mm[k], O.czas ?? 1]); console.log(n, 'maska', k, 'ms', x.ms, 'odczyty', x.odczyty, 'plaskie', x.plaskie); } }
  const r = await page.evaluate(([W, czas, mm]) => { const o = {}; PIX = {}; globalThis.MM = mm; for (const [k, s] of Object.entries(W)) { if (mm[k]) maska(mm[k]); const x = puść(s, k === 'zapis' ? 1 : czas); PIX[k] = x.o; o[k] = { ms: +x.ms.toFixed(1), odZapisu: roz(OUT, x.o) }; } if (PIX.B) o.BdoA = roz(PIX.A, PIX.B); return o; }, [W, O.czas ?? 1, mm]);
  console.log(n, O.wyc ? JSON.stringify(r.BdoA) : JSON.stringify(r));
  if (O.pary) console.log(n, 'pary ms (kafle + kreska) A,B:', JSON.stringify(await page.evaluate(([W, mm, k]) => { const o = []; for (let i = 0; i < k; i++) o.push(...['A', 'B'].map((x) => { delete TEX.reachSampler; const m = maska(mm[x]).ms; return +(m + puść(W[x]).ms).toFixed(0); })); return o; }, [W, mm, O.pary])));
  if (O.mapa) { const q = await page.evaluate(() => { const [w, h] = [FL.w, FL.h], c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), o = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, FL.b); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, o); for (let y = 0; y < h; y++) for (let x = 0; x < w * 4; x++) im.data[(h - 1 - y) * w * 4 + x] = x % 4 === 3 ? 255 : o[y * w * 4 + x]; g.putImageData(im, 0, 0); return c.toDataURL(); }); writeFileSync(`${O.mapa}/${n}.png`, Buffer.from(q.split(',')[1], 'base64')); }
  if (O.zrzut) for (const k of ['A', 'B']) { const q = await page.evaluate((k) => { const c = document.createElement('canvas'); c.width = FB.w; c.height = FB.h; const g = c.getContext('2d'), im = g.createImageData(FB.w, FB.h), o = PIX[k]; for (let y = 0; y < FB.h; y++) for (let x = 0; x < FB.w * 4; x++) im.data[(FB.h - 1 - y) * FB.w * 4 + x] = x % 4 === 3 ? 255 : o[y * FB.w * 4 + x]; g.putImageData(im, 0, 0); return c.toDataURL(); }, k); writeFileSync(`${O.zrzut}/${n}-${k}.png`, Buffer.from(q.split(',')[1], 'base64')); }
  if (O.klasy) console.log('   klasy', JSON.stringify(await page.evaluate(([R, L]) => { const k = puść(R).o, p = puść(L).o, t = {}; for (let y = 0; y < FB.h; y++) for (let x = 0; x < FB.w; x++) { const i = 4 * (y * FB.w + x), q = k[i], tx = Math.min(KL.w - 1, x >> 2), ty = Math.min(KL.h - 1, y >> 2), j = 4 * (ty * KL.w + tx); const c = q === 0 ? 'niebo' : q > 2 ? 'postać/światło' : (KL.p2[j] === 255 ? 'zas8' : KL.p2[j] > 100 ? 'zas4' : KL.p1[j] === 255 ? 'płaski' : KL.p1[j + 2] === 255 ? 'spokojny' : 'inny') + (q === 2 ? ' kreska' : ''); const e = (t[c] ??= [0, 0]); e[0]++; e[1] += p[i] + p[i + 1] + p[i + 2]; } const n = FB.w * FB.h; return Object.fromEntries(Object.entries(t).sort((a, b) => b[1][1] - a[1][1]).map(([c, [a, b]]) => [c, `${(100 * a / n).toFixed(1)}% x${(b / a).toFixed(0)} = ${(b / n).toFixed(1)}`])); }, [rodzaj(W.A), licz(W.B)])));
  if (O.licz && MOKRO) for (const k of B ? ['A', 'B'] : ['A']) console.log('  ', k, JSON.stringify(await page.evaluate((l) => { const p = puść(l).o, n = p.length / 4; let [u, g, m, b, w] = [0, 0, 0, 0, 0]; for (let i = 0; i < p.length; i += 4) { const x = p[i] + p[i + 1] + p[i + 2]; w += x; if (x > 3) { u++; g += p[i]; m += p[i + 1]; b += p[i + 2]; } } return { ulica: +(100 * u / n).toFixed(1), naPikselPrzebiegu: +(w / n).toFixed(1), naPikselUlicy: [g, m, b].map((x) => +(x / u).toFixed(1)).join(' / ') }; }, licz(W[k]))));
  else if (O.licz) {
    const c = await page.evaluate(([W, R]) => { if (MM.A) maska(MM.A); const k = puść(R).o, NAZ = ['niebo', 'środek', 'kreska', 'postać', 'światło'], o = {}; for (const [n, s] of Object.entries(W)) { if (MM[n]) maska(MM[n]); const p = puść(s).o, t = NAZ.map(() => ({ n: 0, d: 0, nr: 0, s: 0, c: 0 })); for (let i = 0; i < p.length; i += 4) { const q = t[k[i]]; q.n++; q.d += p[i]; q.nr += p[i + 1]; q.s += p[i + 2] + p[i + 3]; } const all = t.reduce((a, q) => ({ n: a.n + q.n, d: a.d + q.d, nr: a.nr + q.nr, s: a.s + q.s }), { n: 0, d: 0, nr: 0, s: 0 }); o[n] = Object.fromEntries([...NAZ.map((z, i) => [z, t[i]]), ['razem', all]].map(([z, q]) => [z, `${(100 * q.n / (p.length / 4)).toFixed(1)}%: ${((q.d + q.nr + q.s) / (q.n || 1)).toFixed(1)} = g ${(q.d / (q.n || 1)).toFixed(1)} n ${(q.nr / (q.n || 1)).toFixed(1)} b ${(q.s / (q.n || 1)).toFixed(1)}`])); } return o; }, [Object.fromEntries(Object.entries(W).filter(([k]) => k !== 'zapis').map(([k, s]) => [k, licz(s)])), O.etap === 'kreska' ? rodzaj(W.A) : head + 'in vec2 vUV; out vec4 glFragColor; void main(void) { glFragColor = vec4(1.0 / 255.0); }']);
    for (const [k, v] of Object.entries(c)) console.log('  ', k, JSON.stringify(v));
  }
}
}
await b.close();
