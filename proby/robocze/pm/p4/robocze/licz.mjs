import * as K from './karp.mjs';const pr=(n,s)=>console.log(n,'trójkąty',s.t,JSON.stringify(s.czesci),'światło m2',s.swiatlo.toFixed(2),'pudło u,y,w',s.pudlo.map(p=>p.map(x=>x.toFixed(2)).join(' ')).join(' .. '));
pr('rzeźba',K.rzezba());pr('neon',K.neon());const h=K.holo();pr('holo',h.s);pr('projektor',h.r);
import * as P from './patronka.mjs';pr('relief',P.relief());const ph=P.holo();pr('pat holo',ph.s);pr('pat proj',ph.r);
import { cialo } from './karp.mjs';import { akwarium } from './akwarium.mjs';
const pol=(s,cz)=>{let A=0;const p=s.d.p,n=s.d.n;for(let i=0;i<s.d.i.length;i+=3){const T=[0,1,2].map(k=>s.d.i[i+k]*3);const a=T.map(j=>[p[j],p[j+1]]);A+=Math.abs((a[1][0]-a[0][0])*(a[2][1]-a[0][1])-(a[2][0]-a[0][0])*(a[1][1]-a[0][1]))/2;}return A/2};
console.log('rzut karpia na front m2 (hologram)',pol(K.holo().s).toFixed(1));
for(const [n,s] of [['rzeźba',K.rzezba()],['neon',K.neon()],['holo',K.holo().s],['relief',P.relief()],['pholo',P.holo().s]])console.log(n,'wierzchołki',s.d.p.length/3,'trójkąty',s.d.i.length/3);
{const c=cialo();let L=c.L;console.log('dł. osi',L.toFixed(2),'szer. ciała 2.32');const q=akwarium();console.log('akwarium',q.pole.toFixed(1),'m2, trójk',q.t+q.r.t);
let mn=1e9,mx=-1e9;const s=K.rzezba();const {al,f}=s;for(let i=0;i<s.d.p.length;i+=3){mn=Math.min(mn,s.d.p[i+1]);mx=Math.max(mx,s.d.p[i+1]);}console.log(mn,mx);}
