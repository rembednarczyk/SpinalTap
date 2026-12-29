import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const v=(x,y,z)=>({x,y,z}), K='/tmp/claude-0/s/999399459739/scratchpad/pm/koi1/';
const C={
 bruk10:{oko:v(317.5,1.2,-83.6),cel:v(317,.7,-94),fov:55},
 wsch40:{oko:v(277,.95,-82),cel:v(315.5,5,-94),fov:34},
 podszyldem:{oko:v(312.5,.95,-89.2),cel:v(315,5.1,-94),fov:62},
 drzwiskos:{oko:v(318.3,.95,-91.6),cel:v(314.6,2.0,-94),fov:60}};
const par='weather=rain&look=full,elewacje&crowd=off&traffic=off';
for (const [d,l] of [['dist-finisz',['bruk10','wsch40','podszyldem','drzwiskos']],['dist-przed-finisz',['bruk10','drzwiskos']]]) {
 const g=await gra(K+d,par,{godzina:22});
 try { for (const k of l){const t=Date.now();await kadr(g.page,C[k],'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/kf/'+d+'-'+k+'.png');console.log(d,k,((Date.now()-t)/1000).toFixed(0));} } finally { await g.stop(); }
}
