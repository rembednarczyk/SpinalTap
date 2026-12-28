import * as K from './karp.mjs';const pr=(n,s)=>console.log(n,'trójkąty',s.t,JSON.stringify(s.czesci),'światło m2',s.swiatlo.toFixed(2),'pudło u,y,w',s.pudlo.map(p=>p.map(x=>x.toFixed(2)).join(' ')).join(' .. '));
pr('rzeźba',K.rzezba());pr('neon',K.neon());const h=K.holo();pr('holo',h.s);pr('projektor',h.r);
