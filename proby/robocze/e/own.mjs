import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const O=process.argv[2], R={x:531,z:-53}, N={x:322,z:-80.5};
const g=await gra('/root/wzor-seki/e14a2/dist-po','weather=clear&crowd=off&traffic=off&look=full',{w:720,h:960,godzina:16});
// name, place, hour, camera azimuth, body turn vs camera, dist, height, target, fov
const L=[['a-przod16',R,16,0,0,3,1.1,.84,36],['b-ukosL16',R,16,0,-45,3,1.1,.84,36],['c-tyl16',R,16,0,180,3,1.1,.84,36],
['d-stopaprzod',R,13,Math.PI/2,10,1.3,.7,.1,22],['e-noc-ukosL',N,22,0,-45,3,1.1,.84,36],['f-noc-kolana',N,22,0,0,1.7,.5,.4,30]];
for(const [n,P,h,a,deg,d,ho,c,fov] of L){
 const y=await g.page.evaluate(({P,h})=>{const s=window.__seki;s.jump({clock:{seconds:h*3600}});s.teleport(P.x,P.z,0);s.step(2);return s.state().player.y},{P,h});
 await kadr(g.page,{oko:{x:P.x+Math.sin(a)*d,y:y+ho,z:P.z+Math.cos(a)*d},cel:{x:P.x,y:y+c,z:P.z},fov,przes:0,seki:{...P,yaw:a-deg*Math.PI/180}},`${O}/own-${n}.png`);console.log(n);
}
await g.stop();process.exit(0);
