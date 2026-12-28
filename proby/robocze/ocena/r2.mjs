import { start, wstaw, kadr } from './wstaw.mjs';import * as K from './karp.mjs';
const v=(x,y,z)=>({x,y,z});const w=process.argv.slice(2);
const C={k10:{oko:v(317.5,.95,-83.5),cel:v(315,11.2,-94),fov:62},w40:{oko:v(284,.95,-75),cel:v(314.5,11.5,-94),fov:32}};const g=await start(22,960,540);
try{const h=K.holo();const Z={rzezba:[{typ:'mur',d:K.rzezba().d}],neon:[{typ:'mur',d:K.neon().d}],holo:[{typ:'holo',d:h.s.d},{typ:'mur',d:h.r.d}]};
for(const n of w){await wstaw(g.page,Z[n]);for(const k in C)await kadr(g.page,C[k],`r2/${n}-${k}.png`);}
}finally{await g.stop();}
