import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const K='/tmp/claude-0/s/999399459739/scratchpad/tulow2';
const g=await gra(`${K}/dist-po`,'weather=clear&quality=medium',{godzina:19.2});
try{
 await g.page.evaluate(()=>{const s=window.__seki;window.kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  window.gotowe=async()=>{let od=s.frames();const t=performance.now();while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<200000)await kl();};});
 for(const [kto,px,pz,v,yaw,x0,z0] of [['nao',674,37,3.4,0,674,38],['hana',428,62,1.4,Math.PI/2,424,64.5]]){
  const r=await g.page.evaluate(async([kto,px,pz,v,yaw,x0,z0])=>{const s=window.__seki;s.view(null);await s.tilesAt(px,pz);s.teleport(px,pz,0);s.step(4);await gotowe();s.step(4);
   const w=[...s.session.sim.world];const h=w.find(e=>e.view?.cast===kto);
   if(!h)return{brak:w.filter(e=>e.view?.cast).map(e=>e.view.cast+' '+e.position.x.toFixed(0)+' '+e.position.z.toFixed(0))};
   s.activity(h.id,null);const y=h.position.y;const pics=[];const n=kto==='nao'?44:44;
   const put=(i)=>{h.position.x=x0+Math.sin(yaw)*v*i/60;h.position.z=z0+Math.cos(yaw)*v*i/60;h.position.y=y;h.yaw=yaw;if(h.velocity){h.velocity.x=Math.sin(yaw)*v;h.velocity.z=Math.cos(yaw)*v;h.velocity.y=0;}if(h.activity)h.activity='idle';};
   for(let i=0;i<=80;i+=2){put(i);s.step(1);put(i+1);s.step(1);put(i+2);
    const sx=Math.cos(yaw),sz=-Math.sin(yaw),p=h.position;s.view({x:p.x+sx*2.3-Math.sin(yaw)*0.9,y:p.y+1.15,z:p.z+sz*2.3-Math.cos(yaw)*0.9},{x:p.x,y:p.y+(kto==='nao'?0.7:0.9),z:p.z});
    const od=s.frames();while(s.frames()<=od)await kl();
    if(i===60||i===72){pics.push(s.capture());}}
   return{pics,vel:!!h.velocity,yaw:h.yaw};},[kto,px,pz,v,yaw,x0,z0]);
  console.log(kto,JSON.stringify({...r,pics:r.pics?.length}));
  (r.pics??[]).forEach((p,i)=>writeFileSync(`${K}/r2-gra-${kto}${i}.png`,Buffer.from(p.slice(p.indexOf(',')+1),'base64')));
 }
} finally{await g.stop();}
