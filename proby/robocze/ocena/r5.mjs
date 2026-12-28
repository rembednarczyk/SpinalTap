import { start, wstaw, kadr, godz } from './wstaw.mjs';import * as K from './karp.mjs';import * as P from './patronka.mjs';import { akwarium } from './akwarium.mjs';
const v=(x,y,z)=>({x,y,z});const g=await start(22,1280,720);
try{const h=P.holo(),a=akwarium();await wstaw(g.page,[{typ:'akw',d:a.d},{typ:'mur',d:a.r.d},{typ:'mur',d:P.relief().d}]);
await kadr(g.page,{oko:v(315.5,1.4,-82),cel:v(315.5,1.4,-94),fov:50},'r5/a10.png');await kadr(g.page,{oko:v(319.5,.95,-90.3),cel:v(321.7,1.9,-94),fov:55},'r5/a4.png');
await kadr(g.page,{oko:v(324.5,.95,-83),cel:v(325.7,9.4,-72.4),fov:34},'r5/relief.png');
await wstaw(g.page,[{typ:'ekran',d:h.s.d},{typ:'mur',d:h.r.d}]);await kadr(g.page,{oko:v(324.5,.95,-83),cel:v(325.7,9.8,-72.4),fov:18},'r5/holo.png');
}finally{await g.stop();}
