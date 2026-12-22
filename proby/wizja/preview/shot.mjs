// node preview/shot.mjs [--w 640 --h 360] nazwa "co=siec&..." [nazwa2 "..."]   -> preview/shots/<nazwa>.png
import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url'; import fs from 'fs';
const require = createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
const d = path.dirname(fileURLToPath(import.meta.url)), a = process.argv.slice(2); let w = 640, h = 360; while (a[0]?.startsWith('--')) { const k = a.shift(), v = +a.shift(); if (k === '--w') w = v; else h = v; }
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
for (let i = 0; i < a.length; i += 2) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); let zle; const bl = new Promise((r) => { zle = r; });
  p.on('console', (m) => { if (!/GPU stall|GL Driver/.test(m.text())) console.log(a[i] + ':', m.text()); }); p.on('pageerror', (e) => { console.log('BŁĄD', a[i], (e.stack || e.message).slice(0, 700)); zle(1); });
  await p.goto('file://' + d + '/index.html?' + a[i + 1]); await Promise.race([bl, p.waitForFunction('window.GOTOWE', null, { timeout: 90000 }).catch(() => console.log('limit czasu'))]);
  const u = await p.evaluate('window.ZRZUT'); if (u) fs.writeFileSync(d + '/shots/' + a[i] + '.png', Buffer.from(u.split(',')[1], 'base64')); await p.close();
}
await b.close();
