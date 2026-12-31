import { gra, kadr } from '../lib.mjs';
const v=(x,y,z)=>({x,y,z}), D='/tmp/claude-0/s/999399459739/scratchpad/pm/fszyldy/dist-po';
const g=await gra(D,'weather=rain&quality=low&look=full,elewacje',{godzina:22});
const K={
 'kurt-blisko':{oko:v(368,1.7,-94.5),cel:v(400,8,-98),fov:60},
 'kurt-skos':{oko:v(377,1.7,-90),cel:v(380,8,-100),fov:75},
 'szyldy-wsch':{oko:v(352,1.7,-87),cel:v(372,6,-99),fov:60},
 'koi-ulica':{oko:v(326,1.7,-79),cel:v(313,4,-93.5),fov:55}};
const D2={'dz-kurt':K['kurt-blisko'],'dz-koi':K['koi-ulica']};
try{ for(const n in K){await kadr(g.page,K[n],`w/${n}.png`);console.log(n);}
 await g.page.evaluate(()=>{const s=window.__seki;s.jump({clock:{seconds:13*3600}});s.step(1);});
 for(const n in D2){await kadr(g.page,D2[n],`w/${n}.png`);console.log(n);} } finally{await g.stop();}
