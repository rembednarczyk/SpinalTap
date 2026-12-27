// Czy oba programy kompilują się w WebGL1 (GLSL ES 1.00) i WebGL2.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const src = Object.fromEntries(['przed', 'po'].map((f) => [f, JSON.parse(readFileSync(new URL(f + '.json', import.meta.url)))]));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
console.log(JSON.stringify(await p.evaluate((src) => { const gl = document.createElement('canvas').getContext('webgl'), r = {}; for (const f in src) for (const [k, d] of [['rozmycie', ''], ['kreska', '#define SHADED\n'], ['kreska', ''], ['kreska', '#define SHADED\n#define PAINTED_INK\n']]) { const s = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(s, d + src[f][k]); gl.compileShader(s); r[f + ' ' + k + ' ' + d.replace(/\n|#define/g, '')] = gl.getShaderParameter(s, gl.COMPILE_STATUS) || gl.getShaderInfoLog(s).slice(0, 160); } return r; }, src), null, 1));
await b.close();
