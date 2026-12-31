import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { readFileSync } from 'node:fs';
const L=JSON.parse(readFileSync('/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/lista-ci.json','utf8')), G=JSON.parse(readFileSync('/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/lista-ci4.json','utf8')).kadry;
const v=(x,y,z)=>({x,y,z}), D='/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/dist-po', B='weather=rain&look=full,elewacje&quality=';
const ruch=i=>({oko:v(334.5-0.04*i,1.65,-77.5),cel:v(318-0.04*i,3.6,-73.5),fov:60});
const grodzka=(L.kadry&&L.kadry.grodzka)||null; console.log('grodzka',JSON.stringify(grodzka));
let g=await gra(D,B+'high'); try{ for(const i of [0,1,2]) await kadr(g.page,ruch(i),'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-fokna/ruch'+i+'.png'); if(grodzka) await kadr(g.page,grodzka,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-fokna/grodzka.png'); } finally{await g.stop();}
g=await gra(D,B+'low'); try{ await kadr(g.page,{oko:v(353,1.6,-92),cel:v(351.8,2.2,-100.6),fov:60},'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-fokna/tel-setka.png'); await kadr(g.page,{oko:v(332.8,1.6,-80),cel:v(333.4,2.3,-71.9),fov:60},'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-fokna/tel-siec.png'); } finally{await g.stop();}
console.log('KONIEC');
