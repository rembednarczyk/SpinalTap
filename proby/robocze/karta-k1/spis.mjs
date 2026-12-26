import { readFileSync } from 'node:fs';
for (const n of process.argv.slice(2)) { const s = JSON.parse(readFileSync(`z1/${n}.json`)); const g = {};
 for (const r of s.rows) { const p = `${r.cele}cel ${r.w}x${r.h}`; const nm = r.name ? r.name.replace(/[-:_]?-?\d[\d:_.-]*.*$/,'#') : '(brak)'; const k = `${p} | ${nm}${r.outline?' OBRYS':''} | ${r.mat??''}`.replace(/\d{3,}/g, (x)=>x); const o = (g[k] ??= { c: 0, t: 0, ins:0, th:0 }); o.c++; o.t += r.tri; o.ins+=r.ins; if (r.id>=0&&s.meta[r.id].skinned) o.th++; }
 console.log('==', n, s.clock, s.eye.map((x)=>x.toFixed(1)).join(), 'maxZ', s.maxZ, 'fov', s.fov, 'fog', s.fog, s.rows.length, (s.act/1e6).toFixed(3));
 for (const [k, o] of Object.entries(g).sort((a, b) => b[1].t - a[1].t).slice(0, 70)) console.log(k, '| w', o.c, '| ins', o.ins, '| tr', Math.round(o.t), o.th?'skin':''); }
