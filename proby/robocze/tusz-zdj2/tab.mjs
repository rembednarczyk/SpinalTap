import {readFileSync} from 'node:fs';
const g={}; let bad=0;
for (const f of process.argv.slice(2)) { const r = JSON.parse(readFileSync(f)); const key=r.params;
 for (const w of r.wyniki){ const o=Object.fromEntries(w.out.map(x=>[x.k,x])); if(w.out.some(x=>x.blad||x.gl)) {bad++;console.log('BLAD',r.params,w.name,JSON.stringify(w.out).slice(0,300));}
  const t=k=>w.out.reduce((s,x)=>s+(x[k]??0),0), e=(g[key]??=[]); const q=o.kreska?.koniec??{};
  e.push({s:r.size,n:w.name,h:w.hour,p:q.przedPo,szum:o.cien?.szum,cr:o.cien?.rozne,kr:o.kreska?.rozne,prz:t('przed'),po:t('po'),rp:o.rozmycie?.przed,ro:o.rozmycie?.po,kp:o.kreska?.przed,ko:o.kreska?.po,poz:q.propozycjaPoziom,pol:q.propozycjaPol}); } }
for (const k in g){ console.log('#',k,g[k].length); for(const e of g[k]) console.log(e.s,e.n,e.h,'koniec',JSON.stringify(e.p),'kreska',e.kr,'cien szum/rozne',e.szum,e.cr,'ms',e.prz.toFixed(0),e.po.toFixed(0),(100*(e.po/e.prz-1)).toFixed(0)+'%','rozm',e.rp,e.ro,'kr',e.kp,e.ko,'poz',JSON.stringify(e.poz),'pol',JSON.stringify(e.pol)); 
 const m=e=>e.po/e.prz, l=g[k].map(m).sort((a,b)=>a-b); console.log('mediana', (l[l.length>>1]).toFixed(2), l[0].toFixed(2), l.at(-1).toFixed(2)); }
console.log('bad',bad);
