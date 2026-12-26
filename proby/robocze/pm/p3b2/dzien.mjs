// node dzien.mjs <dist> <out>: bez parametru nocą (3 kadry) i dzień z parametrem (3 kadry) w dwóch wejściach: tryb w argv[4]
import { KADRY, gra, kadr } from '../lib.mjs';
import { readFileSync } from 'node:fs';
const [dist, out, par, godz, lista] = process.argv.slice(2), W = { ...KADRY, ...JSON.parse(readFileSync('p3b2/kadry.json', 'utf8')) };
const g = await gra(dist, par, { godzina: +godz });
try { for (const n of lista.split(',')) { await kadr(g.page, W[n], `${out}/${n}-${godz}.png`); console.log(n); } } finally { await g.stop(); }
