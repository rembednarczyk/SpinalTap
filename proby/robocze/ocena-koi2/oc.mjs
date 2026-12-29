import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/p4/robocze/lib.mjs';
const v=(x,y,z)=>({x,y,z}); const O=process.argv[2];
const K=[
 ['szczyt-05',1334.4,{oko:v(326,9,-80),cel:v(322,14.8,-92.5),fov:55}],
 ['szczyt-28',1336.7,{oko:v(326,9,-80),cel:v(322,14.8,-91),fov:62}],
 ['front25',1339,{oko:v(309,1.7,-74.5),cel:v(317,10.5,-88),fov:65}],
 ['zach40',1341,{oko:v(273,1.7,-79),cel:v(312,9.5,-85),fov:50}],
 ['zach80',1340,{oko:v(233,1.7,-83),cel:v(312,10,-85),fov:40}],
 ['wsch40',1339.5,{oko:v(357,1.7,-83),cel:v(316,10,-85),fov:50}]];
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/koi2/dist-po','weather=rain&look=full,elewacje&crowd=off&traffic=off',{godzina:1320/60});
try{ for(const [n,s,c] of K){ await g.page.evaluate((s)=>{const q=window.__seki;q.jump({clock:{seconds:s*60}});q.step(1);},s); await kadr(g.page,c,`${O}/${n}.png`); console.log(n);} } finally{ await g.stop(); }
