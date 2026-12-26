// trójkąty złożone w punkt na przebieg i rodzaj
import { readFileSync, existsSync } from 'node:fs';
for (const n of ['rynek','krakowskie','dach']) { const s = JSON.parse(readFileSync(`z1/${n}.json`)), rd=(f,C)=>{const b=readFileSync(f);return new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));}; const w={};
 for (const r of s.rows) { if (!/^(parked|vehicles|drones|crowd)/.test(r.name??'')) continue; const f=`z1/${n}-${r.id}-p.bin`; if(!existsSync(f)) {console.log('brak',r.name);continue;} const p=rd(f,Float32Array),I=rd(f.replace('-p','-i'),Uint32Array); let z=0; for(let t=0;t<I.length;t+=3){const [a,b,c]=[I[t]*3,I[t+1]*3,I[t+2]*3]; if([0,1,2].every(k=>p[a+k]===p[b+k]&&p[a+k]===p[c+k])) z++;} const k=r.name; (w[k]??={wywolan:0,tr:I.length/3,zlozone:z}).wywolan++; }
 console.log(n,JSON.stringify(w)); }
