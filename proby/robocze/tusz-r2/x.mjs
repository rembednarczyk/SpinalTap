import {readFileSync} from 'node:fs';
for (const f of process.argv.slice(2)) { const r=JSON.parse(readFileSync(f)); for (const w of r.wyniki) for (const o of w.out) if (o.k==='rozmycie'&&(o.rozne||o.szum)) console.log(r.params,r.size,w.name,w.hour,o.rozne,'max',o.max,'szum',o.szum); }
