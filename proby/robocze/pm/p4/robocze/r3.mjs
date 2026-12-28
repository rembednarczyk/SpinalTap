import { start, wstaw, kadr } from './wstaw.mjs';import * as K from './karp.mjs';import * as P from './patronka.mjs';
const v=(x,y,z)=>({x,y,z});
const C={k10:{oko:v(317.5,.95,-83.5),cel:v(315,14,-94),fov:46},p10:{oko:v(323.5,.95,-83),cel:v(325.4,9.0,-72.4),fov:46},p40:{oko:v(364,.95,-90),cel:v(325,9,-72.4),fov:20}};const g=await start(22,960,540);
try{const h=P.holo();await wstaw(g.page,[{typ:'mur',d:K.rzezba().d},{typ:'mur',d:P.relief().d}]);for(const k in C)await kadr(g.page,C[k],`r3/a-${k}.png`);
await wstaw(g.page,[{typ:'mur',d:K.neon().d},{typ:'holo',d:h.s.d},{typ:'mur',d:h.r.d}]);for(const k in C)await kadr(g.page,C[k],`r3/b-${k}.png`);
}finally{await g.stop();}
