import { start, wstaw, kadr, godz } from './wstaw.mjs';import * as K from './karp.mjs';import * as P from './patronka.mjs';
const v=(x,y,z)=>({x,y,z});
const C={f:{oko:v(315.5,1.4,-82),cel:v(315.5,1.4,-94),fov:50},p10:{oko:v(324.5,.95,-83),cel:v(325.7,9.7,-72.4),fov:34}};const g=await start(22,1280,720);
try{const h=P.holo();await kadr(g.page,C.f,'r4/front.png');await wstaw(g.page,[{typ:'mur',d:P.relief().d}]);await kadr(g.page,C.p10,`r4/relief.png`);
await wstaw(g.page,[{typ:'ekran',d:h.s.d},{typ:'mur',d:h.r.d}]);await kadr(g.page,C.p10,`r4/holo.png`);
await godz(g.page,13);await wstaw(g.page,[{typ:'ekran',d:h.s.d},{typ:'mur',d:h.r.d}],{dzien:1});await kadr(g.page,C.p10,`r4/holo13.png`);
await wstaw(g.page,[{typ:'mur',d:P.relief(1,false).d}],{dzien:1});await kadr(g.page,C.p10,`r4/relief13.png`);
await wstaw(g.page,[{typ:'mur',d:K.rzezba(false).d}],{dzien:1});await kadr(g.page,{oko:v(315.5,.95,-83.5),cel:v(315,14,-94),fov:46},`r4/karp13.png`);
}finally{await g.stop();}
