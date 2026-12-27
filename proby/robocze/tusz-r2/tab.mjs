import {readFileSync} from 'node:fs';
let n=0,bad=0,inne=0,pon=0;
for (const f of process.argv.slice(2)) { let r; try{r=JSON.parse(readFileSync(f));}catch(e){console.log('BRAK',f);continue;}
 console.log('#',f.split('/').at(-2),r.params,r.size);
 const ra=[];
 for (const w of r.wyniki){ n++; const o=Object.fromEntries(w.out.map(x=>[x.k,x])); if(w.out.some(x=>x.blad||x.gl)){bad++;console.log('BLAD',w.name,JSON.stringify(w.out).slice(0,400));}
  const q=o.kreska?.koniec??{}, O=k=>o.cien?(o.cien.odczyty?.[k][0]*o.cien.w*o.cien.h/(o.kreska.w*o.kreska.h)+o.rozmycie.odczyty[k][0]+o.kreska.odczyty[k][0]):o.kreska.odczyty[k][0];
  const t=k=>w.out.reduce((s,x)=>s+(x[k]??0),0); ra.push(t('po')/t('przed')); if(q.przedPo?.kazda)inne++; if(q.przedPo?.ponad)pon++;
  console.log(w.name,w.hour,'inne/ponad/max',Object.values(q.przedPo??{}).join('/'),'main2x',Object.values(q.przedPrzed??{}).join('/'),'osobno',o.rozmycie?.rozne,o.kreska?.rozne,'cien',o.cien?.rozne,o.rozmycie?.info?.zCieniem,'odczyty',O('przed').toFixed(1),O('po').toFixed(1),(100*(O('po')/O('przed')-1)).toFixed(0)+'%','rozm',o.rozmycie?.odczyty.przed.join('^'),o.rozmycie?.odczyty.po.join('^'),'kr',o.kreska.odczyty.przed.join('^'),o.kreska.odczyty.po.join('^'),'bezCienia',o.rozmycie?.udzial[2],'ms',(t('po')/t('przed')).toFixed(2),o.rozmycie?.przed,o.rozmycie?.po,o.kreska.przed,o.kreska.po); }
 ra.sort((a,b)=>a-b); console.log('  czas mediana',ra[ra.length>>1]?.toFixed(2),ra[0]?.toFixed(2),ra.at(-1)?.toFixed(2)); }
console.log({n,bad,inne,pon});
