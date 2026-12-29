// seki-heavy timeout 900 node zdj.mjs <dist> <katalog wyjściowy> "<parametry>" <godzina> <kadr,kadr> [kadry.json]   (najwyżej 6 kadrów na wejście do kolejki)
import { readFileSync } from 'node:fs';
import { KADRY, gra, kadr } from './lib.mjs';
const [dist, out, par, godz, lista, wlasne] = process.argv.slice(2), W = wlasne ? JSON.parse(readFileSync(wlasne, 'utf8')) : {}, n = lista.split(',');
if (n.length > (process.env.KW < 700 ? 12 : 6)) { console.error('najwyżej 6 kadrów na jedno wejście do kolejki'); process.exit(2); }
const g = await gra(dist, par, { godzina: +godz, w: +(process.env.KW ?? 1280), h: +(process.env.KH ?? 720) });
try { for (const k of n) { const t = Date.now(); await kadr(g.page, W[k] ?? KADRY[k], `${out}/${k}-${godz}.png`); console.log(k, ((Date.now() - t) / 1000).toFixed(0), 's'); } } finally { await g.stop(); }
