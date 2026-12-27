import {readFileSync} from 'node:fs';
for (const f of process.argv.slice(2)) { let r; try { r = JSON.parse(readFileSync(f)); } catch { continue; } if(!r.wyniki) continue;
 console.log('#', r.params, r.size);
 for (const w of r.wyniki) for (const o of w.out) console.log(w.name, w.hour, o.blad ?? [o.k, `${o.w}x${o.h}`, 'rozne', o.rozne, 'max', o.max, 'szum', o.szum, 'odLod', o.odLod, 'przedOdLod', o.przedOdLod, JSON.stringify(o.udzial), 'ms', o.przed, o.po, JSON.stringify(o.koniec ?? o.info ?? ''), 'gl', o.gl].join(' '));
}
