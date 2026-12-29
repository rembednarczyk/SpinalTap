import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
import { zrodlo } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/narz/zrodlo.mjs';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const S = '/tmp/claude-0/s/999399459739/scratchpad', SRC = { A: `${S}/pm/lzejsza/przed/packages/engine/src`, B: process.env.BSRC ?? `${S}/v-lzejsza-wt/packages/engine/src` };
const kadry = process.argv[2].split(','), warianty = JSON.parse(process.argv[3]);
const sh = {};
for (const [k, d] of Object.entries(SRC)) { const l = await zrodlo(d, 'npr/line-art.ts', ['LINE_ART_FRAGMENT']), c = await zrodlo(d, 'npr/contact-shade.ts', ['CONTACT_BLUR_FRAGMENT', 'CONTACT_OCCLUSION_FRAGMENT']); sh[k] = { line: l.LINE_ART_FRAGMENT, blur: c.CONTACT_BLUR_FRAGMENT, occ: c.CONTACT_OCCLUSION_FRAGMENT }; }
const R = await zrodlo(SRC.B, 'npr/ink-reach.ts', ['INK_FLAT_FRAGMENT', 'INK_REACH_FRAGMENT', 'INK_TILE', 'inkLimits']); sh.flat = R.INK_FLAT_FRAGMENT; sh.reach = R.INK_REACH_FRAGMENT;
const lim = {}; for (const w of [0, 1]) for (const p of [0, 1]) lim[`${w}${p}`] = [...R.inkLimits(!!w, !!p)];
const conv = (s, defs) => `#version 300 es\nprecision highp float;\nprecision highp int;\n${['WEBGL2', ...defs].map((d) => `#define ${d}`).join('\n')}\nout highp vec4 glFragColor;\n` + s.replace(/precision highp float;/, '').replace(/texture2D\(/g, 'texture(').replace(/varying /g, 'in ').replace(/gl_FragColor/g, 'glFragColor');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage(); page.on('console', (m) => /GPU stall/.test(m.text()) || console.log(m.text())); page.on('pageerror', (e) => console.log('ERR', e.message));
await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2', { antialias: false });
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_texture_filter_anisotropic');
  const bytes = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  const VS = '#version 300 es\nin vec2 position; out vec2 vUV; void main(){ vUV = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }';
  const progs = new Map(), prog = (fs) => { if (progs.has(fs)) return progs.get(fs); const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.log('COMPILE', gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); progs.set(fs, p); return p; };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([1, 1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1]), gl.STATIC_DRAW);
  const tex = (int, w, h, fmt, type, data, filter, aniso) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, filter); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameterf(gl.TEXTURE_2D, 0x84fe, aniso); return x; };
  const draw = (fs, w, h, one, texs, U, filter, read) => {
    const t = tex(one ? gl.R8 : gl.RGBA8, w, h, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, null, filter ?? gl.NEAREST, 1), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h);
    const p = prog(fs); gl.useProgram(p); let u = 0; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name); if (a.type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + u); if (!texs[a.name]) console.log('brak tex', a.name); gl.bindTexture(gl.TEXTURE_2D, texs[a.name]); gl.uniform1i(l, u++); } else { const v = U[a.name]; if (!v) { console.log('brak', a.name); continue; } gl[`uniform${v.length}fv`](l, v); } }
    const at = gl.getAttribLocation(p, 'position'); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6);
    let o; if (read) { o = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, o); } gl.deleteFramebuffer(fb); if (gl.getError()) console.log('gl err'); return { t, o };
  };
  let rec; globalThis.wczytaj = (r) => { rec = { ...r, d: new Float32Array(bytes(r.d).buffer), n: new Uint32Array(bytes(r.n).buffer), c: new Uint32Array(bytes(r.c).buffer) }; };
  globalThis.probuj = (v, sh, lim) => {
    const [W0, H0] = rec.dims, [w, h] = [v.w, v.h], [ox, oy] = [v.ox, v.oy]; let seed = v.seed ?? 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const d = new Float32Array(w * h), n = new Uint32Array(w * h), c = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) { d.set(rec.d.subarray((y + oy) * W0 + ox, (y + oy) * W0 + ox + w), y * w); n.set(rec.n.subarray((y + oy) * W0 + ox, (y + oy) * W0 + ox + w), y * w); c.set(rec.c.subarray((y + oy) * W0 + ox, (y + oy) * W0 + ox + w), y * w); }
    // cienkie linie: 1-2 px, bliżej o k, czasem inna normalna; pion, poziom, skos, odcinki
    for (let q = 0; q < (v.linie ?? 0); q++) {
      const kind = Math.floor(rnd() * 3), len = 6 + Math.floor(rnd() * 120), th = rnd() < 0.7 ? 1 : 2, k = v.slabe ? 1 + (rnd() < 0.5 ? -1 : 1) * (0.001 + 0.013 * rnd()) : [0.985, 0.97, 0.93, 0.6, 1.02, 1.05][Math.floor(rnd() * 6)], turn = rnd() < 0.4, depth = !turn || rnd() < 0.5; let x = Math.floor(rnd() * w), y = Math.floor(rnd() * h); const nn = Math.floor(rnd() * 2 ** 30) >>> 0;
      for (let i = 0; i < len; i++) { for (let j = 0; j < th; j++) { const X = x + (kind === 0 ? j : 0), Y = y + (kind === 0 ? 0 : j); if (X < w && Y < h) { const z = Y * w + X; if (d[z] > 0) { if (depth) d[z] *= k; if (turn && !v.slabe) n[z] = (n[z] & 0xc0000000) | nn; else if (turn) { let r = n[z] & 0xc0000000; for (const b of [0, 10, 20]) { const e = ((nn >> b) & 127) - 64; r |= Math.min(1023, Math.max(0, ((n[z] >>> b) & 1023) + e * 2)) << b; } n[z] = r >>> 0; } } } } if (kind !== 1) y++; if (kind !== 0) x++; }
    }
    const pol = !!v.pol, D = tex(pol ? gl.R16F : gl.R32F, w, h, gl.RED, gl.FLOAT, d, gl.LINEAR, 4), N = tex(gl.RGB10_A2, w, h, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, n, gl.LINEAR, 4), C = tex(gl.RGBA8, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c.buffer), gl.NEAREST, 1);
    const U = { ...rec.U }, sc = (a, k) => a.map((x) => x * k), add = (...a) => a[0].map((_, i) => a.reduce((s, q) => s + q[i], 0));
    const [A0, U0, M0] = [U.inkAcross, U.inkUp, U.inkMiddle];
    U.inkMiddle = add(M0, sc(A0, (2 * ox + w) / W0 - 1), sc(U0, (2 * oy + h) / H0 - 1)); U.inkAcross = sc(A0, w / W0); U.inkUp = sc(U0, h / H0); U.texel = [1 / w, 1 / h];
    U.lineParams = [v.krok ?? 1, ...U.lineParams.slice(1)];
    const len = (q) => Math.hypot(...q), dot = (a, b) => a.reduce((q, x, i) => q + x * b[i], 0), a = U.inkAcross, u = U.inkUp, m = U.inkMiddle, au = sc(a, 1 / len(a)), uu = sc(u, 1 / len(u)), sx = 1 / len(a), sy = 1 / len(u);
    const fw = m.map((x, i) => x - dot(m, au) * au[i] - dot(m, uu) * uu[i]);
    Object.assign(U, { lens: [sx, sy, -dot(m, au) * sx, -dot(m, uu) * sy], upView: [au[1], uu[1], fw[1]], tiles: [Math.floor(w / 4), Math.floor(h / 4)], shares: [Math.floor(w / 2), Math.floor(h / 2)], wide: [U.lineParams[0] > 1 ? 1 : 0], limits: lim[`${U.lineParams[0] > 1 ? 1 : 0}${pol ? 1 : 0}`] });
    const [tw, th] = U.tiles, [sw, shh] = U.shares, G = { depthSampler: D, normalSampler: N, colorSampler: C };
    const F = draw(sh.flat, tw, th, false, G, U, gl.LINEAR, true), Rr = draw(sh.reach, tw, th, false, { textureSampler: F.t }, U, gl.NEAREST, true), T = { ...G, reachSampler: Rr.t };
    const occ = draw(sh.occ, sw, shh, true, G, { ...U, shadeParams: [1, 0.6, 0.18, 70], tanHalf: [1 / sx, 1 / sy] });
    const out = {};
    // blur drawn at full resolution of the line art's input
    for (const k of ['A', 'B']) for (const shaded of [true, false]) { const bl = draw(sh[k].blur, v.pol2 ? sw : w, v.pol2 ? shh : h, true, { ...T, textureSampler: occ.t }, { ...U, texel: [2 / w, 2 / h] }); out[k + shaded] = draw(shaded ? sh[k].line : sh[k].goly, w, h, false, { ...T, textureSampler: shaded ? bl.t : C }, { ...U, shadeParams: [0, 0.6, 0.18, 0] }, null, true).o; gl.deleteTexture(bl.t); }
    const roz = (p, q) => { let n = 0, one = 0, mx = 0; const g = []; for (let i = 0; i < p.length; i += 4) { let e = 0; for (let j = 0; j < 4; j++) e = Math.max(e, Math.abs(p[i + j] - q[i + j])); if (e) { n++; if (e > 1) one++; mx = Math.max(mx, e); if (g.length < 6) g.push(`${(i / 4) % w},${Math.floor(i / 4 / w)}:${e}`); } } return n ? `INNE ${n} (>1: ${one}, max ${mx}) ${g.join(' ')}` : '0'; };
    const share = (p, c0, lo) => { let q = 0; for (let i = c0; i < p.length; i += 4) if (p[i] >= lo) q++; return Math.round(400 * q / p.length); };
    let zm = 0; for (let i = 0; i < out.Atrue.length; i += 4) if (out.Atrue[i] !== ((c[i / 4]) & 255)) zm++;
    for (const t of [D, N, C, F.t, Rr.t, occ.t]) gl.deleteTexture(t);
    return `cien: ${roz(out.Atrue, out.Btrue)} | bez cienia: ${roz(out.Afalse, out.Bfalse)} | kafle zas ${share(Rr.o, 0, 100)}% zas2 ${share(Rr.o, 0, 250)}% scian ${share(Rr.o, 1, 200)}% ruszone px ${Math.round(100 * zm / (w * h))}%`;
  };
});
const E = ['ENCODED_NORMALS'], SH = { flat: conv(sh.flat, E), reach: conv(sh.reach, []), occ: conv(sh.A.occ, E), ...Object.fromEntries(['A', 'B'].map((k) => [k, { blur: conv(sh[k].blur, ['PAINTED_INK']), line: conv(sh[k].line, ['SHADED', 'PAINTED_INK', ...E]), goly: conv(sh[k].line, ['PAINTED_INK', ...E]) }])) };
if (sh.A.occ !== sh.B.occ) console.log('przebieg cienia inny');
for (const kd of kadry) {
  const f = (x) => `${S}/pm/lzejsza/${kd.includes('/') ? kd : 'wej/' + kd}/kreska.${x}`, k = JSON.parse(readFileSync(f('json'))), g = (t) => gunzipSync(readFileSync(f(`${t}.gz`))).toString('base64');
  const dims = k.textures.depthSampler.dims.slice(0, 2);
  await page.evaluate((r) => wczytaj(r), { dims, U: Object.fromEntries(Object.entries(k.uniforms).map(([a, x]) => [a, x.v])), d: g('depthSampler'), n: g('normalSampler'), c: g('colorSampler') });
  for (const v of warianty) { const q = { ox: 0, oy: 0, ...v }; q.w = Math.min(q.w ?? dims[0], dims[0] - q.ox); q.h = Math.min(q.h ?? dims[1], dims[1] - q.oy); console.log(kd, JSON.stringify(q), '\n   ', await page.evaluate(([v, s, l]) => probuj(v, s, l), [q, SH, lim])); }
}
await b.close();
