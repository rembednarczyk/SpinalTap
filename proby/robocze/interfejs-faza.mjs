import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch(); const p = await b.newPage();
console.log(b.version(), await p.evaluate(() => { const proba = (cel) => { const o = []; const z = (e) => o.push('zwykły'); const c = (e) => { o.push('capture'); e.stopImmediatePropagation(); }; window.addEventListener('k', z); window.addEventListener('k', c, true); cel.dispatchEvent(new Event('k', { bubbles: true })); window.removeEventListener('k', z); window.removeEventListener('k', c, true); return o; }; return { window: proba(window), body: proba(document.body) }; }));
await b.close();
