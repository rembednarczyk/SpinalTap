import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib-p3a3.mjs';
const v=(x,y,z)=>({x,y,z});
const L=[[22,'pas26',{oko:v(345,1.7,-94),cel:v(331,4.6,-72.5),fov:60}],
[22,'ramen17',{oko:v(309,1.7,-89),cel:v(312,5.8,-72),fov:60}],
[22,'koi4',{oko:v(316.8,1.7,-89.2),cel:v(314.8,6.6,-94),fov:60}],
[22,'cok',{oko:v(327,1.6,-91),cel:v(331,1.6,-98),fov:60}],
[13,'plb',{oko:v(335.2,2.2,-80.5),cel:v(332,5.5,-72.5),fov:60}],
[13,'ramen',{oko:v(309,1.7,-84),cel:v(314.2,6.6,-72),fov:60}]];
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/dist-finisz','weather=rain&look=full,elewacje&crowd=off&traffic=off',{godzina:22});
let h=22;
try{for(const [q,n,k] of L){ if(q!==h){h=q;await g.page.evaluate((q)=>{const s=window.__seki;s.jump({clock:{seconds:q*3600}});s.step(1);},q);}
 const t=Date.now(); await kadr(g.page,k,`w/${n}-${q}.png`); console.log(n,q,((Date.now()-t)/1000).toFixed(0),'s');}}finally{await g.stop();}
