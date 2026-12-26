import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { serwer } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
for (const [n, d] of [['main', 'pm/wspolne/f2a2439/dist'], ['po', 'pm/rece2/dist-po'], ['main', 'pm/wspolne/f2a2439/dist'], ['po', 'pm/rece2/dist-po']]) {
  const s = await serwer('/tmp/claude-0/s/999399459739/scratchpad/' + d), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => console.log('błąd', e.message));
  const t = Date.now(); await p.goto(s.url + '?seed=11');
  try { await p.waitForFunction(() => window.__seki?.ready === true, null, { timeout: 200000 }); console.log(n, ((Date.now() - t) / 1000).toFixed(1), 's'); } catch (e) { console.log(n, 'brak po 200 s'); }
  await b.close(); s.stop();
}
