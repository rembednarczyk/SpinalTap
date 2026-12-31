// kompilacja wariantów, próbniki, pobrane pliki, błąd wczytania, utrata kontekstu
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs';
import { serwer } from './v-graffiti-lib.mjs';
const [dist, out, wariant, tryb = ''] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const { chromium } = createRequire(join0(execSync('npm root -g').toString().trim()))('playwright'); function join0(p) { return p + '/x.js'; }
const s = await serwer(dist), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } }); const req = [], err = [];
page.on('request', (r) => { if (/textures\//.test(r.url())) req.push(r.url().split('/').pop()); });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) err.push(m.text().slice(0, 300)); }); page.on('pageerror', (e) => err.push('PAGE ' + e.message.slice(0, 300)));
if (tryb === 'blad') await page.route(/graffiti.*webp/, (r) => r.abort());
await page.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype, link = P.linkProgram, get = P.getProgramParameter; globalThis.__prog = [];
  P.linkProgram = function (p) { link.call(this, p); globalThis.__prog.push([this, p]); };
});
await page.goto(`${s.url}?seed=3&weather=rain&crowd=off&traffic=off&models=off&${wariant}`);
await page.evaluate(async () => { const k = performance.now() + 120000; for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } if (performance.now() > k) throw new Error(n); await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
const shot = async (n) => { const png = await page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(r)); s.setPaused(true); s.simClock(true); s.jump({ clock: { seconds: 13 * 3600 } }); s.teleport(700, 320, 0); s.step(1); s.view({ x: 704.48, y: -18.73, z: 324.9 }, { x: 705.89, y: -18.38, z: 334.8 }); const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled())) await kl(); return s.capture(); }); writeFileSync(`${out}/${n}.png`, Buffer.from(png.split(',')[1], 'base64')); };
const n = wariant.replace(/[^a-z]+/g, '-') + tryb;
await shot(n);
const progs = await page.evaluate(() => { const o = []; for (const [gl, p] of globalThis.__prog) { if (!gl.isProgram(p)) continue; const ok = gl.getProgramParameter(p, gl.LINK_STATUS); const k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; const smp = []; for (let i = 0; i < k; i++) { const u = gl.getActiveUniform(p, i); if ([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_3D, gl.SAMPLER_2D_ARRAY].includes(u.type)) smp.push(u.name + (u.size > 1 ? '*' + u.size : '')); } if (!ok) o.push('NIE LINKUJE ' + gl.getProgramInfoLog(p)); else if (smp.includes('graffitiSampler')) o.push(smp.length + ' ' + smp.join(',')); } const gl = globalThis.__prog[0]?.[0]; return { razem: globalThis.__prog.length, max: gl?.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS), o }; });
if (tryb === 'kontekst') {
  const r = await page.evaluate(async () => { const c = [...document.querySelectorAll('canvas')].map((x) => [x, x.getContext('webgl2')]).find(([, g]) => g); const gl = c[1], e = gl.getExtension('WEBGL_lose_context'); e.loseContext(); await new Promise((r) => setTimeout(r, 1500)); const lost = gl.isContextLost(); e.restoreContext(); await new Promise((r) => setTimeout(r, 15000)); return [lost, gl.isContextLost()]; });
  console.log('kontekst', r); await shot(n + '-po');
}
if (tryb === 'blad') { console.log('po błędzie gra', await page.evaluate(() => window.__seki.state().screen)); }
console.log(JSON.stringify({ wariant, tryb, req: [...new Set(req)], ile: req.filter((x) => /graffiti/.test(x)).length, progs, err: [...new Set(err)].slice(0, 12) }, null, 1));
await b.close(); s.stop();
