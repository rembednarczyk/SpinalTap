import { CONTACT_BLUR_FRAGMENT as B } from './contact-shade.ts';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await b.newPage();
const fix = (t) => '#version 300 es\n' + t.replace(/varying/g, 'in').replace(/texture2D/g, 'texture').replace(/gl_FragColor/g, 'glFragColor').replace('precision highp float;', 'precision highp float;\nout vec4 glFragColor;');
const v = { nowy: fix(B.replace('#ifdef WEBGL2', '#if 1')), stary: fix(B.replace('#ifdef WEBGL2', '#if 0')) };
v.bezPytania = v.nowy.replace(/  if \(!anyShare\(\)\).*\n/, '');
v.samoPytanie = v.nowy.replace(/return texelFetch[^;]*;/, 'return texture(textureSampler, (floor(uv * vec2(size)) + 0.5) / vec2(size)).r;');
v.lod0 = v.nowy.replace(/bool anyShare[^]*?\n}/, (m) => m.replace(/texture\(textureSampler, (a|b|vec2\([^)]*\))\)/g, 'textureLod(textureSampler, $1, 0.0)'));
v.staryInny = v.stary.replace('float sum = 0.0;', 'float sum = 0.0; if (d > 1e9) { glFragColor = vec4(0.5); return; }');
const out = await page.evaluate(async ({ v, W, H }) => {
  const gl = document.createElement('canvas').getContext('webgl2'); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const hw = W >> 1, hh = H >> 1; let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const share = new Uint8Array(hw * hh); for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) share[y * hw + x] = (rnd() < 0.02 ? rnd() * 80 : 0);
  const depth = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) depth[y * W + x] = y > H * 0.9 ? 0 : (x % 90 < 12 ? 6 : 8 + y * 0.05) + rnd() * 0.01;
  const tex = (u, i, f, t, w, h, d, m) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d); for (const n of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, n, m); for (const n of [10242, 10243]) gl.texParameteri(gl.TEXTURE_2D, n, 33071); return x; };
  tex(0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, hw, hh, share, gl.NEAREST); tex(1, gl.R32F, gl.RED, gl.FLOAT, W, H, depth, gl.LINEAR);
  const rt = tex(2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, W, H, null, gl.NEAREST); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0); gl.viewport(0, 0, W, H);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([1, 1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1]), gl.STATIC_DRAW);
  const run = (f, m) => {
    const p = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 position; out vec2 vUV; void main(){vUV=position*0.5+0.5; gl_Position=vec4(position,0.0,1.0);}'], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, x); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
    gl.bindAttribLocation(p, 0, 'position'); gl.linkProgram(p); gl.useProgram(p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(gl.getUniformLocation(p, 'textureSampler'), 0); gl.uniform1i(gl.getUniformLocation(p, 'depthSampler'), 1); gl.uniform2f(gl.getUniformLocation(p, 'texel'), 2 / W, 2 / H);
    gl.activeTexture(gl.TEXTURE0); for (const n of [10240, 10241]) gl.texParameteri(gl.TEXTURE_2D, n, m); gl.drawArrays(gl.TRIANGLES, 0, 6);
    const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a;
  };
  const base = run(v.stary, gl.NEAREST), res = {};
  for (const [n, f] of [['stary', v.stary], ['staryInny', v.staryInny], ['nowy', v.nowy], ['lod0', v.lod0], ['bezPytania', v.bezPytania], ['samoPytanie', v.samoPytanie]]) {
    const a = run(f, n.startsWith('stary') ? gl.NEAREST : gl.LINEAR); let r = 0, mx = 0; const ex = [];
    for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - base[i]); if (d) { r++; mx = Math.max(mx, d); if (ex.length < 6) ex.push([(i / 4) % W, Math.floor(i / 4 / W), base[i], a[i]]); } }
    res[n] = { r, mx, ex };
  }
  return res;
}, { v, W: +process.argv[2], H: +process.argv[3] });
console.log(JSON.stringify(out, null, 0).replace(/},/g, '},\n')); await b.close();
