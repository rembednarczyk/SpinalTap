import { start, wstaw, kadr } from './wstaw.mjs';import { Siatka } from './siatka.mjs';import { execSync } from 'node:child_process';
const v=(x,z,y=.95)=>({x,y,z});const m=new Siatka('koi');m.pud(6,16.5,14.5,17,-1.4,.6,[1,.1,.0],{lit:2});const p=new Siatka('klinika');p.pud(7,9,7.2,12.2,.1,.6,[0,1,.2],{lit:2});
const ck={x:315,y:14.5,z:-94},cp={x:325.7,y:9.5,z:-72};
const Z={w40a:[281,-77.5],w40b:[279,-80],w40c:[284,-74],w80a:[240,-61],w80b:[238,-68],w80c:[246,-70],e40a:[352,-80],e40b:[356,-88],e80a:[392,-88]};
const Q={w40a:[290,-85],w40b:[285,-85],w40c:[288,-90],e40a:[356,-98],e40b:[362,-96],e40c:[364,-90],e80a:[398,-104],e80b:[404,-100],w80a:[250,-79]};
const part=process.argv[2];const g=await start(22,480,270);
try{await wstaw(g.page,[{typ:'mur',d:m.d},{typ:'mur',d:p.d}]);for(const [n,[x,z]] of Object.entries(part==='k'?Z:Q)){const c=part==='k'?ck:cp;await kadr(g.page,{oko:v(x,z),cel:c,fov:n.includes('80')?22:36},`sc/${part}-${n}.png`);}}finally{await g.stop();}
