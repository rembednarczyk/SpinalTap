const { gra, kadr } = await import('/root/wzor-seki/praca/r8/lib8.mjs');import { readFileSync, writeFileSync } from 'node:fs';
const out='/root/wzor-seki/praca/oc8w', s=JSON.parse(readFileSync('/root/wzor-seki/praca/w/kadry.json','utf8')).tyl10.seki;
const g=await gra('/root/wzor-seki/praca/dist-po','look=full',{godzina:13});
try{
 const y0=await g.page.evaluate(p=>{const q=window.__seki;q.teleport(p.x,p.z,p.yaw);q.step(1);return q.state().player.y},s);
 const K=(a,r,cy)=>{const w=s.yaw+Math.PI+a;return{oko:{x:s.x+Math.sin(w)*r,y:y0+cy+.15,z:s.z+Math.cos(w)*r},cel:{x:s.x,y:y0+cy,z:s.z},fov:30,seki:{x:s.x,z:s.z,yaw:s.yaw}}};
 await kadr(g.page,K(.8,1.1,1.45),out+'/zimny.png');
 await kadr(g.page,K(.8,1.1,1.45),out+'/tylP.png');console.log(1);
 await kadr(g.page,K(-.8,1.1,1.45),out+'/tylL.png');console.log(2);
 await g.page.evaluate(()=>{const q=window.__seki,d=q.session.sim.domain,inv=d.inventory,k=inv.nextUid;q.jump({inventory:{...inv,items:[...inv.items,{uid:`i${k}`,def:'ballistic_vest',rarity:'common',level:1}],nextUid:k+1},equipment:{...d.equipment,torso:`i${k}`,head:null}});q.step(2)});
 for(const [n,inp,ile,a] of [['bieg-tyl',{moveZ:1,sprint:true},50,.6],['bieg-przod',{moveZ:1,sprint:true},58,2.5],['bieg-bok',{moveZ:1,sprint:true},66,1.5],['chod',{moveZ:.45},70,-2.3]]){
 const png=await g.page.evaluate(async({s,inp,ile,a})=>{const q=window.__seki,kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  q.view(null);await kl();q.teleport(s.x,s.z,s.yaw);q.step(5);await kl();
  for(let k=0;k<ile;k+=6){q.step(Math.min(6,ile-k),inp);if(k+30>ile)await kl();}
  const p=q.state().player,w=s.yaw+Math.PI+a,r=1.9;q.view({x:p.x+Math.sin(w)*r,y:p.y+1.45,z:p.z+Math.cos(w)*r},{x:p.x,y:p.y+1.05,z:p.z});
  const od=q.frames(),t0=performance.now();while(!(q.frames()>od+1&&q.modelsLoading()===0)&&performance.now()-t0<30000)await kl();return q.capture();},{s,inp,ile,a});
 writeFileSync(`${out}/${n}.png`,Buffer.from(png.slice(png.indexOf(',')+1),'base64'));console.log(n);}
}finally{await g.stop()}
