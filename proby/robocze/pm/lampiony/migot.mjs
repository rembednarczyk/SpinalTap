// node migot.mjs <dist> <out>: 2 kadry × 3 przesunięcia oka w bok o 3 cm, sucha noc
import { KADRY, gra, kadr } from '../lib.mjs';
import { readFileSync } from 'node:fs';
const [dist, out] = process.argv.slice(2), W = JSON.parse(readFileSync('/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/kadry.json', 'utf8'));
const g = await gra(dist, 'weather=clear&look=full,elewacje', { godzina: 22 });
try {
  for (const [n, k] of [['mega', KADRY.mega]]) for (let i = 0; i < 3; i++) {
    const d = Math.hypot(k.cel.x - k.oko.x, k.cel.z - k.oko.z), x = -(k.cel.z - k.oko.z) / d * 0.03 * i, z = (k.cel.x - k.oko.x) / d * 0.03 * i;
    await kadr(g.page, { ...k, oko: { ...k.oko, x: k.oko.x + x, z: k.oko.z + z }, cel: { ...k.cel, x: k.cel.x + x, z: k.cel.z + z } }, `${out}/${n}-${i}.png`);
    console.log(n, i);
  }
} finally { await g.stop(); }
