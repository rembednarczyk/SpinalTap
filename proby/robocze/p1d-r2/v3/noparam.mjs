// Bez parametru: ta sama klatka na main i na gałęzi, dwa kadry; skróty programów shaderów.
import { gra, klatka, zrodla, KADRY, PO, PRZED } from './h.mjs';
import { writeFileSync } from 'node:fs';
const w = process.argv[2], { page, stop } = await gra(w === 'main' ? PRZED : PO, 'weather=rain', {});
const { kadr } = await import('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/lib.mjs');
try { for (const k of ['prog', 'mega']) await kadr(page, k, `out/n-${w}-${k}.png`); const z = await zrodla(page); writeFileSync(`out/n-${w}.json`, JSON.stringify([...z.keys()].sort())); console.log(w, 'programów', z.size, 'farba', [...z.values()].filter((t) => /brushed|0\.99216|0\.98824/.test(t)).length); } finally { await stop(); }
