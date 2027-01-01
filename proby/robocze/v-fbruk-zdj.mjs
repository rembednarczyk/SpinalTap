// node v-fbruk-zdj.mjs <dist> <out> "<par>" <godz> <kadry,..> <kadry.json> [w h]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { KADRY, gra, kadr } from './pm/lib.mjs';
const [dist, out, par, godz, lista, plik, w = 960, h = 540] = process.argv.slice(2), W = JSON.parse(readFileSync(plik, 'utf8'));
mkdirSync(out, { recursive: true });
const g = await gra(dist, par, { godzina: +godz, w: +w, h: +h });
g.page.on('console', (m) => { if (/error|warn/i.test(m.type()) ) console.log('[kons]', m.text().slice(0, 300)); });
try { for (const k of lista.split(',')) { const t = Date.now(); await kadr(g.page, W[k] ?? KADRY[k], `${out}/${k}.png`); console.log(k, ((Date.now() - t) / 1000).toFixed(0), 's'); } } finally { await g.stop(); }
