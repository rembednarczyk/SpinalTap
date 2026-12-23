import {readFileSync} from 'node:fs'; import {Sklad} from '../szkic/sklad.mjs'; import {DOMY,zbuduj} from '../szkic/typy.mjs';
const D=Object.fromEntries(JSON.parse(readFileSync('../dziewiec.json')).map(x=>[x.id,x]));
// Nawis: odległość zastrzałów od czoła pięter pośrednich
{const rise=12,n=4,v0=1,h=(rise-v0-.35)/n,F=i=>-3.7+i*4.38/3;const a=[.1,-3.35],b=[v0+h*3-.05,F(3)-.02];for(const i of [1,2,3]){const v=v0+h*i,t=(v-a[0])/(b[0]-a[0]),w=a[1]+(b[1]-a[1])*t;console.log('nawis pietro',i,'spód',v.toFixed(2),'czoło w',F(i).toFixed(2),'wysunięcie nad niższym',(F(i)-F(i-1)).toFixed(2),'oś zastrzału w',w.toFixed(2),'szczelina do lica zastrzału',(w-.21*Math.hypot(1,(b[1]-a[1])/(b[0]-a[0]))-F(i)).toFixed(2));}}
// ile pól naprawdę świeci: czworokąty/wachlarze k=1 pogrupowane po (część,kolor) -> liczone wywołaniami q/wach
for(const d of DOMY){const S=new Sklad();let n=0,m=0;const q0=S.q.bind(S),w0=S.wach.bind(S);S.q=(a,b,c,e,col,o={})=>{if(o.k===1){n++;}q0(a,b,c,e,col,o);};S.wach=(p,c,o={})=>{if(o.k===1)n++;w0(p,c,o);};zbuduj(S,d,D[d.id],2);
 // malowane okna boczne k=2: spodziewana liczba zapalonych
 let ok=0;for(let i=0;i<S.aux.length/4;i+=6){if(S.aux[i*4]===2){const s=S.aux[i*4+2],bay=S.uvw[i*4+2],st=S.uvw[i*4+3];let U=0,V=0;for(let j=0;j<6;j++){U=Math.max(U,S.uvw[(i+j)*4]);V=Math.max(V,S.uvw[(i+j)*4+1]);}ok+=Math.floor(U/bay+.01)*Math.floor(V/st+.01)*s;}}
 console.log(d.id,d.typ,'swieci wg autora',S.swieci,'pola k=1',n,'+ okna boczne z shadera (oczekiwane)',ok.toFixed(1));}
