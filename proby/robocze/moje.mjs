import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/p4/robocze/lib.mjs';
const v=(x,y,z)=>({x,y,z}),O=process.argv[2];
const K=[['bok',{oko:v(319.2,.95,-91.4),cel:v(315,5,-94),fov:58}],['zach40',{oko:v(278,.95,-85),cel:v(315,4,-94),fov:40}],['v40',{oko:v(352,.95,-84),cel:v(316,4,-94),fov:60}],['v75',{oko:v(388,.95,-82),cel:v(316,4,-94),fov:24}],['ruch1',{oko:v(317.5,1.2,-87),cel:v(317.5,2,-94),fov:52}],['ruch2',{oko:v(317.5,1.2,-87),cel:v(317.5,2,-94),fov:52}]];
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-po','weather=rain&look=full,elewacje&crowd=off&traffic=off',{godzina:22});
try{for(const [n,k] of K){ if(n==='ruch2') await g.page.evaluate(()=>window.__seki.step(120)); await kadr(g.page,k,`${O}/${n}.png`);console.log(n);} }finally{await g.stop();}
