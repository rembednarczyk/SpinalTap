import { KADRY, gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const S = '/tmp/claude-0/s/999399459739/scratchpad';
const g = await gra(S + '/pm/p1d2b/dist-po', 'weather=clear&crowd=off&traffic=off&models=off&look=neony', { godzina: 22 });
const log = []; g.page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 600)); }); g.page.on('pageerror', (e) => log.push('PAGEERROR ' + e));
try { for (const k of ['zdobienia', 'mega']) { await kadr(g.page, KADRY[k], `${S}/v-p1d2b-neony-${k}.png`); console.log(k); }
 console.log('błędy', log.length, log.slice(0, 5)); } finally { await g.stop(); }
