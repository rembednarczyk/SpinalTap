import {gra,kadr} from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const g=await gra('/root/wzor-seki/e14a/dist-po','look=full',{w:800,h:800,godzina:12});
try{const q={x:325,z:-80};
for(const [n,a] of [['przod',0],['tyl',Math.PI]]){const oko={x:q.x+Math.sin(a)*3.2,y:1.2,z:q.z+Math.cos(a)*3.2};
await kadr(g.page,{oko,cel:{x:q.x,y:0.9,z:q.z},fov:40,seki:{...q,yaw:0}},'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gra-'+n+'.png');console.log(n)}}finally{await g.stop()}
