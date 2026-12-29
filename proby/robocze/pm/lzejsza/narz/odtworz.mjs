// odtworz.mjs <katalog wejść> <kadry> <opcje json> : puszcza przebieg kreski na zapisanych wejściach.
// {A: srcDir, B: srcDir, licz: true, czas: n, etap: 'kreska'}
import { readFileSync, existsSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
import { zrodlo } from './zrodlo.mjs';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const [wej, lista, opt = '{}'] = process.argv.slice(2), O = { etap: 'kreska', ...JSON.parse(opt) };
const PLIK = { kreska: ['npr/line-art.ts', 'LINE_ART_FRAGMENT'] }[O.etap];
const src = async (d) => (await zrodlo(d, PLIK[0], [PLIK[1]]))[PLIK[1]];
const A = await src(O.A), B = O.B ? await src(O.B) : null;
const conv = (s, head) => head + s.replace(/precision highp float;/, '').replace(/texture2D\(/g, 'texture(').replace(/varying /g, 'in ').replace(/gl_FragColor/g, 'glFragColor');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage(); page.on('console', (m) => console.log(m.text())); page.on('pageerror', (e) => console.log('ERR', e.message));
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
      else if (t.as === 'r32f') gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, new Float32Array(d.buffer));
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
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([1, 1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1]), gl.STATIC_DRAW);
  globalThis.puść = (fs, razy = 1) => {
    const p = prog(fs); gl.useProgram(p); let u = 0; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), base = a.name.replace('[0]', ''), loc = gl.getUniformLocation(p, a.name);
      if (a.type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, TEX[base]); if (!TEX[base]) console.log('brak', base); gl.uniform1i(loc, u++); continue; }
      const v = REC.uniforms[base]?.v; if (!v) { if (!globalThis.EXTRA?.[base]) console.log('brak uniformu', base); }
      const w = v ?? globalThis.EXTRA?.[base] ?? [0, 0, 0, 0]; const set = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[a.type]; if (set) gl[set](loc, w); else gl.uniformMatrix4fv(loc, false, w); }
    const at = gl.getAttribLocation(p, 'position'); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const o = new Uint8Array(FB.w * FB.h * 4); const ts = [];
    for (let i = 0; i < razy; i++) { const t0 = performance.now(); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.readPixels(0, 0, FB.w, FB.h, gl.RGBA, gl.UNSIGNED_BYTE, o); ts.push(performance.now() - t0); }
    ts.sort((a, b) => a - b); return { o, ms: ts[ts.length >> 1] };
  };
  globalThis.roz = (a, b) => { let n = 0, m = 0, n1 = 0; const gdzie = []; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3])); if (d) { n++; if (d > 1) n1++; if (d > m) m = d; if (gdzie.length < 12) gdzie.push(`${(i / 4) % FB.w},${(i / 4 / FB.w) | 0}:${d}`); } } return { inne: n, ponad1: n1, najw: m, gdzie: gdzie.join(' ') }; };
});
const licz = (s) => {
  // every texture read goes through a counting wrapper
  const names = ['depthSampler', 'normalSampler', 'colorSampler', 'textureSampler'];
  let t = s.replace(/void main\(void\)/, 'void main0(void)');
  t = t.replace(/textureLod\((depthSampler|normalSampler|colorSampler|textureSampler), ?/g, 'L_$1(').replace(/texelFetch\((depthSampler|normalSampler|colorSampler|textureSampler), ?/g, 'F_$1(').replace(/texture\((depthSampler|normalSampler|colorSampler|textureSampler), ?/g, 'T_$1(');
  const at = t.indexOf('float depthAt(');
  const decl = 'vec4 LICZ = vec4(0.0);\n' + names.map((n, i) => (new RegExp(`uniform (highp |mediump )?sampler2D ${n}`).test(t.slice(0, at)) ? `vec4 T_${n}(vec2 uv) { LICZ[${i}] += 1.0; return texture(${n}, uv); }\nvec4 L_${n}(vec2 uv, float l) { LICZ[${i}] += 1.0; return textureLod(${n}, uv, l); }\nvec4 F_${n}(ivec2 uv, int l) { LICZ[${i}] += 1.0; return texelFetch(${n}, uv, l); }\n` : '')).join('');
  t = t.slice(0, at) + (/uniform sampler2D colorSampler/.test(t.slice(at)) ? 'uniform sampler2D colorSampler;\n' : '') + decl.replace('', '') + t.slice(at).replace(/uniform sampler2D colorSampler;/, '');
  if (/T_colorSampler/.test(t) && !/vec4 T_colorSampler/.test(t)) t = t.replace('vec4 LICZ = vec4(0.0);\n', 'vec4 LICZ = vec4(0.0);\nvec4 T_colorSampler(vec2 uv) { LICZ[2] += 1.0; return texture(colorSampler, uv); }\nvec4 L_colorSampler(vec2 uv, float l) { LICZ[2] += 1.0; return textureLod(colorSampler, uv, l); }\nvec4 F_colorSampler(ivec2 uv, int l) { LICZ[2] += 1.0; return texelFetch(colorSampler, uv, l); }\n');
  return t + '\nvoid main(void) { main0(); glFragColor = LICZ / 255.0; }\n';
};
// 0 niebo, 1 świat bez kreski, 2 świat z kreską, 3 postać, 4 światło
const rodzaj = (s) => s.replace(/void main\(void\)/, 'float RODZ = 0.0;\nvoid main0(void)').replace(/vec3 paintedInk\(/, 'float RODZAJ = 0.0;\nvec3 paintedInk(')
  .replace(/float beside = /, 'RODZAJ = kind > 1.5 ? 4.0 : kind > 0.5 ? 3.0 : 1.0;\n  float beside = ').replace(/return mix\(shaded, mix\(dark, airColor, air\), line \* inkStrength\);/, 'if (line > 0.0) RODZAJ = 2.0;\n  return shaded;')
  + '\nvoid main(void) { main0(); glFragColor = vec4(RODZAJ / 255.0, 0.0, 0.0, 1.0); }\n';
const suma = {};
for (const n of lista.split(',')) {
  const f = (x) => `${wej}/${n}/${O.etap}.${x}`; if (!existsSync(f('json'))) { console.log('brak', n); continue; }
  const rec = JSON.parse(readFileSync(f('json'))); for (const t of Object.keys(rec.textures)) rec.textures[t].data = gunzipSync(readFileSync(f(`${t}.gz`))).toString('base64'); rec.out = gunzipSync(readFileSync(f('out.gz'))).toString('base64');
  await page.evaluate((r) => nowy(r), rec);
  const head = rec.src.slice(0, rec.src.indexOf('in vec2 vUV')), W = { zapis: rec.src, A: conv(A, head), ...(B ? { B: conv(B, head) } : {}) };
  const r = await page.evaluate(([W, czas]) => { const o = {}; PIX = {}; for (const [k, s] of Object.entries(W)) { const x = puść(s, k === 'zapis' ? 1 : czas); PIX[k] = x.o; o[k] = { ms: +x.ms.toFixed(1), odZapisu: roz(OUT, x.o) }; } if (PIX.B) o.BdoA = roz(PIX.A, PIX.B); return o; }, [W, O.czas ?? 1]);
  console.log(n, JSON.stringify(r));
  if (O.licz) {
    const c = await page.evaluate(([W, R]) => { const k = puść(R).o, NAZ = ['niebo', 'środek', 'kreska', 'postać', 'światło'], o = {}; for (const [n, s] of Object.entries(W)) { const p = puść(s).o, t = NAZ.map(() => ({ n: 0, d: 0, nr: 0, s: 0, c: 0 })); for (let i = 0; i < p.length; i += 4) { const q = t[k[i]]; q.n++; q.d += p[i]; q.nr += p[i + 1]; q.s += p[i + 2] + p[i + 3]; } const all = t.reduce((a, q) => ({ n: a.n + q.n, d: a.d + q.d, nr: a.nr + q.nr, s: a.s + q.s }), { n: 0, d: 0, nr: 0, s: 0 }); o[n] = Object.fromEntries([...NAZ.map((z, i) => [z, t[i]]), ['razem', all]].map(([z, q]) => [z, `${(100 * q.n / (p.length / 4)).toFixed(1)}%: ${((q.d + q.nr + q.s) / (q.n || 1)).toFixed(1)} = g ${(q.d / (q.n || 1)).toFixed(1)} n ${(q.nr / (q.n || 1)).toFixed(1)} b ${(q.s / (q.n || 1)).toFixed(1)}`])); } return o; }, [Object.fromEntries(Object.entries(W).filter(([k]) => k !== 'zapis').map(([k, s]) => [k, licz(s)])), rodzaj(W.A)]);
    for (const [k, v] of Object.entries(c)) console.log('  ', k, JSON.stringify(v));
  }
}
await b.close();
