import { start, wstaw, kadr } from './wstaw.mjs';import * as K from './karp.mjs';
const v=(x,y,z)=>({x,y,z});
const k10={oko:v(318.5,.95,-83.5),cel:v(315,11,-94),fov:62};const g=await start(22,960,540);
try{const t=async(n,l)=>{console.log(await wstaw(g.page,l));await kadr(g.page,k10,`r1/${n}.png`);};
const h=K.holo();
await t('rzezba',[{typ:'mur',d:K.rzezba().d}]);
for(const [n,k] of Object.entries({w40a:{oko:v(281,.95,-70),cel:v(314,13,-94),fov:40},e40a:{oko:v(352,.95,-84),cel:v(316,13,-94),fov:40}}))await kadr(g.page,k,`r1/${n}.png`);
await t('neon',[{typ:'mur',d:K.neon().d}]);await t('holo',[{typ:'holo',d:h.s.d},{typ:'mur',d:h.r.d}]);
}finally{await g.stop();}
