import { serwer } from '../pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer('/tmp/claude-0/s/999399459739/scratchpad/pm/tusz/dist-po'), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 806, height: 271 } }); page.on('pageerror', (e) => console.log('BŁĄD', e.message));
await page.goto(`${s.url}?quality=high&models=off&crowd=off&traffic=off&koszt=panel`);
await page.waitForFunction(() => '__cityCost' in window, null, { timeout: 200000 });
await page.evaluate(() => { const p = WebGL2RenderingContext.prototype, d = p.drawElements, bf = p.bindFramebuffer; const K = new WeakMap(); window.__q = null;
  p.drawElements = function (...a) { if (window.__q) { const pr = this.getParameter(this.CURRENT_PROGRAM); if (!K.has(pr)) { let k = 'rys'; for (const s of this.getAttachedShaders(pr) ?? []) { const t = this.getShaderSource(s) ?? ''; if (/float contactOcclusion\(/.test(t)) k = 'CIEN'; else if (/uniform float inkStrength/.test(t)) k = /colorSampler/.test(t) ? 'KRESKA+cien' : 'KRESKA'; else if (/float wsum/.test(t) && /uniform vec2 texel/.test(t)) k = 'ROZMYCIE'; } K.set(pr, k); } window.__q.push(K.get(pr)); } return d.apply(this, a); }; });
for (const off of [[], ['still'], ['ink'], []]) {
  const r = await page.evaluate(async (off) => { try { window.__cityCost.parts.only(off); } catch (e) { return String(e); } const s = window.__seki, w = async (n) => { const f = s.frames(); while (s.frames() < f + n) await new Promise((r) => setTimeout(r, 20)); }; await w(4); window.__q = []; const f0 = s.frames(); await w(4); const q = window.__q, n = s.frames() - f0; window.__q = null; const c = {}; for (const x of q) c[x] = +((c[x] ?? 0) + 1 / n).toFixed(2); return c; }, off);
  console.log(JSON.stringify(off), JSON.stringify(r));
}
await b.close(); s.stop();
