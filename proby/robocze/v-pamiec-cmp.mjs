import { readFileSync } from 'node:fs';
const S='/tmp/claude-0/s/999399459739/scratchpad/'; const [a,b]=['przed','po'].map(n=>JSON.parse(readFileSync(S+`v-pamiec-${n}.json`)));
console.log('siatki',a.length,b.length,'kolejność nazw ta sama',a.every((m,i)=>m.name===b[i].name),'typowane',a.filter(m=>m.typed).length,b.filter(m=>m.typed).length);
let max={},bad=0,vs=0,tri=0,maxc=0,n=0;
a.forEach((m,i)=>{const p=b[i]; vs+=m.v; tri+=m.idx.length/3; if(m.v!==p.v||m.idx.length!==p.idx.length||m.idx.some((x,j)=>x!==p.idx[j])||m.kinds.join()!==p.kinds.join()){bad++;console.log('RÓŻNE',m.name)}
 for(const k of m.kinds){const x=m.data[k],y=p.data[k]; if(x.length!==y.length)bad++; x.forEach((v,j)=>{n++; if(Math.fround(v)!==y[j])bad++; const d=Math.abs(v-y[j]); if(d>(max[k]??0))max[k]=d; if(k==='position')maxc=Math.max(maxc,Math.abs(v));});}});
console.log({wierzcholki:vs,trojkaty:tri,liczb:n,niezgodne_z_fround:bad,najwieksza_roznica:max,najwieksza_wspolrzedna:maxc});
