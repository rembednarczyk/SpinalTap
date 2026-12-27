import {readFileSync} from 'node:fs';
for (const f of process.argv.slice(2)) { const r = JSON.parse(readFileSync(f)); if(!/quality=high$/.test(r.params)) continue;
 for (const w of r.wyniki){ const o=Object.fromEntries(w.out.map(x=>[x.k,x])); const u=(k,i)=>o[k].udzial[i]??0;
  const c=.25*(u('cien',0)+2*u('cien',2)+14*(u('cien',3))+ 2*u('cien',1)), c2=c+.25*12*u('cien',1);
  const b0=u('rozmycie',0)+33*(1-u('rozmycie',0)), b1=u('rozmycie',0)+5*u('rozmycie',2)+37*u('rozmycie',3);
  const sh=u('kreska',3)+u('kreska',4), sk=u('kreska',0), l0=2*sk+19*(1-sk), l1=2*sk+15*(1-sk-sh)+19*sh;
  const a=c+b0+l0,b=c+b1+l1; console.log(r.size,w.name,w.hour,'cien',c.toFixed(2)+'..'+c2.toFixed(2),'rozm',b0.toFixed(1),b1.toFixed(1),'kreska',l0.toFixed(1),l1.toFixed(1),'razem',a.toFixed(1),b.toFixed(1),(100*(b/a-1)).toFixed(0)+'%', 'ms', w.out.reduce((s,x)=>s+x.przed,0).toFixed(0), w.out.reduce((s,x)=>s+x.po,0).toFixed(0)); } }
