import { start, wstaw, kadr, godz } from './wstaw.mjs';import * as K from './karp.mjs';import * as P from './patronka.mjs';import { akwarium } from './akwarium.mjs';
const v=(x,y,z)=>({x,y,z});const hN=K.holo(),pN=P.holo();const a=(n)=>{const q=akwarium(n);return[{typ:'akw',d:q.d},{typ:'mur',d:q.r.d}]};
export const M=(n,noc)=>({dzis:[],rzezba:()=>[{typ:'mur',d:K.rzezba(noc).d}],neon:()=>[{typ:'mur',d:K.neon().d}],holo:()=>[{typ:'holo',d:hN.s.d},{typ:'mur',d:hN.r.d}],relief:()=>[{typ:'mur',d:P.relief(noc).d}],pholo:()=>[{typ:'ekran',d:pN.s.d},{typ:'mur',d:pN.r.d}],akw:()=>a(noc)}[n]);
export const C={k10:{oko:v(315.3,.95,-83.8),cel:v(314.6,14.2,-94),fov:44},k40:{oko:v(284,.95,-74),cel:v(314.5,13,-94),fov:24},k80:{oko:v(238,.95,-68),cel:v(312,13,-94),fov:24},
 dach80:{oko:v(246,24,-62),cel:v(312,13,-94),fov:24},dach:{oko:v(322,17.4,-73.4),cel:v(315,14.8,-94),fov:34},
 p10:{oko:v(324.5,.95,-83),cel:v(325.7,9.3,-72.4),fov:34},p40:{oko:v(364,.95,-90),cel:v(326,9,-72.4),fov:24},p80:{oko:v(398,.95,-104),cel:v(326,9,-72.4),fov:24},
 a10:{oko:v(316.4,1.2,-82.6),cel:v(316.6,2.2,-94),fov:46},a4:{oko:v(319.5,.95,-90.3),cel:v(321.7,1.9,-94),fov:55},a40:{oko:v(352,.95,-84),cel:v(318,2.6,-94),fov:24}};
if(process.argv[2]){const [gz,pog,...l]=process.argv.slice(2);if(l.length>6)process.exit(2);const noc=+gz>20;const g=await start(+gz,1280,720,pog);let o='';
try{for(const x of l){const [m,c]=x.split('-');if(m!==o){const q=M(m,noc);await wstaw(g.page,typeof q==='function'?q():q,{dzien:noc?0:1,czas:7.3});o=m;}await kadr(g.page,C[c],`k/${m}-${c}-${gz}.png`);console.log(x);}}finally{await g.stop();}}
