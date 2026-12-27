// v2-tusz: w jednej klatce gry (dist-po) łańcuch rozmycie+kreska z main i z gałęzi, źródła z git; każda różnica bajtu liczona.
import { readFileSync, writeFileSync } from 'node:fs';
import { gra, kadr } from '../pm/lib.mjs';
const S = '/tmp/claude-0/s/999399459739/scratchpad', V = S + '/v2-tusz';
const [par, W, H, godz, nazwa, lista] = process.argv.slice(2);
const old = JSON.parse(readFileSync(V + '/przed.json')), neu = JSON.parse(readFileSync(V + '/po.json'));
const painted = /full|kreska/.test(par);
const fix = (t, d) => '#version 300 es\n' + ['WEBGL2', ...d].map((x) => `#define ${x}\n`).join('') + t.replace(/varying/g, 'in').replace(/texture2D/g, 'texture').replace(/gl_FragColor/g, 'glFragColor').replace('precision highp float;', 'precision highp float;\nprecision highp sampler2D;\nout vec4 glFragColor;');
const D = ['ENCODED_NORMALS', 'SHADED', ...(painted ? ['PAINTED_INK'] : [])];
const licz = (t) => { const m = 'out vec4 glFragColor;', i = t.indexOf(m) + m.length; const b = t.slice(i).replace(/\btextureLod\(/g, 'L_(').replace(/\btexture\(/g, 'T_(').replace(/void main\(void\)/, 'void main_()'); return t.slice(0, i) + '\nint R_=0;\nvec4 T_(sampler2D s, vec2 u){R_++;return texture(s,u);}\nvec4 L_(sampler2D s, vec2 u, float l){R_++;return textureLod(s,u,l);}\n' + b + '\nvoid main(){main_();glFragColor=vec4(float(R_)/255.0,0.0,0.0,1.0);}'; };
const P = {};
for (const k of ['cien', 'rozmycie', 'kreska']) { P[k + '0'] = fix(old[k], D); P[k + '1'] = fix(neu[k], D); P[k + '0L'] = licz(P[k + '0']); P[k + '1L'] = licz(P[k + '1']); }
// main z głębokością czytaną z podanym poziomem: sprawdza przypuszczenie autora o dachu.
P.rozmycieLod = P.rozmycie0.replace(/texture\(depthSampler, (\w+)\)/g, 'textureLod(depthSampler, $1, 0.0)');
if (P.rozmycieLod === P.rozmycie0) throw new Error('podmiana');
const g = await gra(process.env.DIST ?? `${S}/pm/tusz/dist-po`, par, { w: +W, h: +H, godzina: +godz });
const wepnij = () => g.page.evaluate(({ P }) => {
  const pr = WebGL2RenderingContext.prototype; if (window.__v) return;
  const draw = pr.drawElements, T = (window.__v = { on: false, out: null });
  const kinds = new WeakMap(), tw = new Map();
  const kind = (gl, p) => { if (!kinds.has(p)) { let k = null; for (const s of gl.getAttachedShaders(p) ?? []) { const t = gl.getShaderSource(s) ?? ''; if (gl.getShaderParameter(s, gl.SHADER_TYPE) !== gl.FRAGMENT_SHADER) continue; if (/float contactOcclusion\(/.test(t)) k = 'cien'; else if (/uniform float inkStrength/.test(t)) k = 'kreska'; else if (/float wsum/.test(t) && /uniform vec2 texel/.test(t)) { k = 'rozmycie'; T.nowe = /textureLod\(depthSampler/.test(t); } } kinds.set(p, k); } return kinds.get(p); };
  const twin = (gl, p, n) => { let m = tw.get(p); if (!m) tw.set(p, (m = {})); if (!m[n]) { const q = gl.createProgram(); for (const s of gl.getAttachedShaders(p)) { const t = gl.getShaderParameter(s, gl.SHADER_TYPE), c = gl.createShader(t); gl.shaderSource(c, t === gl.FRAGMENT_SHADER ? P[n] : gl.getShaderSource(s)); gl.compileShader(c); if (!gl.getShaderParameter(c, gl.COMPILE_STATUS)) throw new Error(n + gl.getShaderInfoLog(c)); gl.attachShader(q, c); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const a = gl.getActiveAttrib(p, i); gl.bindAttribLocation(q, gl.getAttribLocation(p, a.name), a.name); } gl.linkProgram(q); if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw new Error(n + gl.getProgramInfoLog(q)); m[n] = q; }
    const q = m[n]; gl.useProgram(q); const set = { 0x1406: 'uniform1f', 0x8B50: 'uniform2fv', 0x8B51: 'uniform3fv', 0x8B52: 'uniform4fv', 0x1404: 'uniform1i', 0x8B5E: 'uniform1i' };
    for (let i = 0; i < gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(q, i), f = gl.getUniformLocation(p, u.name); if (!f) throw new Error('uniform ' + u.name + ' ' + n); const v = gl.getUniform(p, f), l = gl.getUniformLocation(q, u.name); u.type === 0x8B5C ? gl.uniformMatrix4fv(l, false, v) : gl[set[u.type]](l, v); } return q; };
  let main = null;
  const diff = (X, Y, ch) => { const r = { inne: 0, max: 0, ponad: 0 }; for (let i = 0; i < X.length; i += 4) { let m = 0; for (let c = 0; c < ch; c++) m = Math.max(m, Math.abs(X[i + c] - Y[i + c])); if (!m) continue; r.inne++; r.max = Math.max(r.max, m); const a = X[i] - Y[i], b = X[i + 1] - Y[i + 1], c = X[i + 2] - Y[i + 2], y = a * .29889531 + b * .58662247 + c * .11448223, q = a * .59597799 - b * .2741761 - c * .32180189, z = a * .21147017 - b * .52261711 + c * .31114694; if (.5053 * y * y + .299 * q * q + .1957 * z * z > 35215 * .04) r.ponad++; } return r; };
  pr.drawElements = function (...a) {
    const gl = this, p = T.on && !T.busy ? gl.getParameter(gl.CURRENT_PROGRAM) : null, k = p && kind(gl, p);
    if (!k) return draw.apply(gl, a);
    T.busy = true;
    try {
      const vp = [...gl.getParameter(gl.VIEWPORT)], w = vp[2], h = vp[3], act = gl.getParameter(gl.ACTIVE_TEXTURE), fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      const read = () => { const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
      const go = (n) => { n ? twin(gl, p, n) : gl.useProgram(p); draw.apply(gl, a); return read(); };
      const sr = (n) => { const b = go(n); let s = 0; for (let i = 0; i < b.length; i += 4) s += b[i]; return +(s / (w * h)).toFixed(2); };
      const o = (T.out[k] = { w, h, odcz: [sr(k + '0L'), sr(k + '1L')] });
      const unit = gl.getUniform(p, gl.getUniformLocation(p, 'textureSampler') ?? gl.getUniformLocation(p, 'depthSampler'));
      gl.activeTexture(gl.TEXTURE0 + unit);
      if (k === 'rozmycie') {
        o.filtr = [gl.getTexParameter(gl.TEXTURE_2D, 10241), gl.getTexParameter(gl.TEXTURE_2D, 10240)]; o.nowe = T.nowe;
        const f0 = gl.createFramebuffer(), ow = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, f0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ow, 0); o.bityRG = [gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.FRAMEBUFFER_ATTACHMENT_RED_SIZE), gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.FRAMEBUFFER_ATTACHMENT_GREEN_SIZE)]; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.deleteFramebuffer(f0);
        const A = go('rozmycie0'), B = go(null); o.mainPo = diff(A, B, 1); o.mainMain = diff(A, go('rozmycie0'), 1); o.lodPo = diff(go('rozmycieLod'), B, 1);
        const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + 15); const b15 = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const x of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, x, gl.NEAREST); for (const x of [10242, 10243]) gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE); gl.bindTexture(gl.TEXTURE_2D, b15);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); twin(gl, p, 'rozmycie0'); draw.apply(gl, a); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.deleteFramebuffer(f); main = t;
      }
      if (k === 'kreska' && main) {
        const B = go(null); const shot = () => { gl.activeTexture(gl.TEXTURE0 + unit); const was = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, main); const r = go('kreska0'); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, was); return r; };
        const A = shot(); o.mainPo = diff(A, B, 4); o.mainMain = diff(A, shot(), 4); o.alfa = B.filter((_, i) => i % 4 === 3 && B[i] !== 255).length; gl.deleteTexture(main); main = null;
      }
      gl.useProgram(p); draw.apply(gl, a); gl.activeTexture(act); const e = gl.getError(); if (e) o.gl = e;
    } catch (e) { T.out['blad_' + k] = String(e).slice(0, 300); gl.useProgram(p); draw.apply(gl, a); }
    T.busy = false;
  };
}, { P });
await wepnij();
const v = (x, y, z) => ({ x, y, z });
const K = {
  dachy: { oko: v(282, 29, -82), cel: v(440, 20, -92.5), fov: 62, przes: 0.24 }, mega: { oko: v(340.2, 0.7, -92.9), cel: v(420, 9.5, -95.4), fov: 55, przes: 0.2 },
  prog: { oko: v(321.5, 0.75, -73.3), cel: v(316.4, 1.7, -93.6), fov: 62, przes: 0.24 },
  zasieg: { oko: v(300, 45, -130), cel: v(300, 0, -81), seki: v(300, 0, -81) }, zasieg2: { oko: v(500, 30, -90), cel: v(530, 0, -45), seki: v(530, 0, -45) },
  sylwetka: { oko: v(536, 0.3, -52), cel: v(537.2, 2.6, -49.4), seki: { x: 537, z: -50, yaw: 1 } },
  niebo: { oko: v(330, 1.7, -83), cel: v(345, 16, -80), seki: { x: 326, z: -83 } }, ziemia: { oko: v(320, 1.0, -84), cel: v(323, 0, -82), seki: { x: 322, z: -82 } },
};
for (let i = 0; i < 6; i++) K['obrot' + i] = { oko: v(528 + i * 0.37, 1.9 + 0.13 * i, -60 + i * 0.41), cel: v(528 + 8 * Math.cos(0.6 * i), 0.2 + 0.5 * i, -60 + 8 * Math.sin(0.6 * i)), seki: { x: 528 + 3 * Math.cos(0.6 * i), z: -60 + 3 * Math.sin(0.6 * i), yaw: i } };
const wyn = [];
const zm = async (n) => { const o = await g.page.evaluate(async () => { const T = window.__v, s = window.__seki; T.out = {}; T.on = true; const f = s.frames(), t = performance.now(); while (s.frames() < f + 2 && performance.now() - t < 60000) await new Promise((r) => setTimeout(r, 20)); T.on = false; return T.out; }); wyn.push({ n, ...o }); writeFileSync(`${V}/${nazwa}.json`, JSON.stringify(wyn)); const q = (d) => d && [d.inne, d.max, d.ponad].join('/'), r = o.rozmycie ?? {}, k = o.kreska ?? {}, c = o.cien ?? {}; const S0 = (i) => c.odcz && (c.odcz[i] * c.w * c.h / (k.w * k.h) + r.odcz[i] + k.odcz[i]).toFixed(1); console.log(n, `${k.w}x${k.h}`, 'KRESKA main/po', q(k.mainPo), 'main/main', q(k.mainMain), '| ROZM main/po', q(r.mainPo), 'main/main', q(r.mainMain), 'mainLod/po', q(r.lodPo), '| odczyty', S0(0), S0(1), JSON.stringify([c.odcz, r.odcz, k.odcz]), 'filtr', r.filtr?.join(), 'bity RG', r.bityRG?.join(), 'nowe', r.nowe, 'alfa<255', k.alfa, Object.keys(o).filter((x) => x.startsWith('blad')).map((x) => o[x]).join(), c.gl ?? r.gl ?? k.gl ?? ''); };
try {
  for (const n of lista.split(',')) {
    if (K[n]) { await kadr(g.page, K[n], `${V}/${nazwa}-${n}.png`); await zm(n); }
    if (n === 'okno') { for (const [w, h] of [[901, 507], [507, 901], [+W, +H]]) { await g.page.setViewportSize({ width: w, height: h }); await g.page.waitForTimeout(2500); await zm(`okno ${w}x${h}`); } }
    if (n === 'kontekst') { await g.page.evaluate(async () => { const c = [...document.querySelectorAll('canvas')].map((c) => c.getContext('webgl2')).find(Boolean), e = c.getExtension('WEBGL_lose_context'); e.loseContext(); await new Promise((r) => setTimeout(r, 1500)); e.restoreContext(); }); await g.page.waitForTimeout(15000); await zm('po utracie kontekstu'); }
    if (n === 'cien') { for (const on of [false, true]) { const r = await g.page.evaluate((on) => { const s = window.__seki; return Object.keys(s).filter((k) => /graph|setting|shade/i.test(k)).join(); }, on); console.log('hooki', r); break; } }
  }
} finally { await g.stop(); }
