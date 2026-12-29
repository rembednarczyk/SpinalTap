// node zdj.mjs <dist> <katalog> <godzina> <parametry> <kadr[+karp],...> [szer] [wys]
import { gra, kadr } from '../p4/robocze/lib.mjs';
import { wstaw } from '../p4/robocze/wstaw.mjs';
import { rzezba } from '../p4/robocze/karp.mjs';
const v = (x, y, z) => ({ x, y, z });
export const C = {
  a4: { oko: v(319.5, .95, -90.3), cel: v(321.7, 1.9, -94), fov: 55 },
  a10: { oko: v(316.4, 1.2, -82.6), cel: v(316.6, 2.2, -94), fov: 46 },
  a40: { oko: v(352, .95, -84), cel: v(318, 2.6, -94), fov: 24 },
  skos: { oko: v(334, .95, -86.5), cel: v(317, 3.4, -94), fov: 50 },
  bruk: { oko: v(316.2, 1.5, -83.4), cel: v(316.4, -.4, -91.5), fov: 46 },
  s10: { oko: v(315, 1.0, -83.4), cel: v(315, 5.0, -94), fov: 40 },
  k10: { oko: v(315.4, .95, -81.5), cel: v(315, 8.0, -94), fov: 76 },
  k40: { oko: v(350, .95, -79.5), cel: v(315.5, 8.2, -94), fov: 34 },
  d4: { oko: v(315, 1.1, -90), cel: v(315, 1.75, -94), fov: 50 },
  bar: { oko: v(315, 1.25, -101), cel: v(315.5, 1.3, -94), fov: 62, seki: { x: 312.5, z: -100, yaw: 0 } },
};
const [dist, out, godz, par, lista, w = 1280, h = 720] = process.argv.slice(2);
const n = lista.split(','); if (n.length > 6) process.exit(2);
const g = await gra(dist, par, { godzina: +godz, w: +w, h: +h });
let karp = false;
try {
  for (const x of n) {
    const [k, z] = x.split('+'), t = Date.now();
    if (!!z !== karp) { await wstaw(g.page, z ? [{ typ: 'mur', d: rzezba(+godz > 20).d }] : [], { dzien: +godz > 20 ? 0 : 1 }); karp = !!z; }
    await kadr(g.page, C[k], `${out}/${k}${z ? '-karp' : ''}-${godz}.png`);
    console.log(x, ((Date.now() - t) / 1000).toFixed(0), 's');
  }
} finally { await g.stop(); }
