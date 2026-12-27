import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const K='/tmp/claude-0/s/999399459739/scratchpad/tulow2';
const g=await gra(`${K}/dist-po`,'weather=clear&quality=medium',{godzina:19.2});
try{
 await g.page.evaluate(()=>{const s=window.__seki;window.kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  window.gotowe=async()=>{let od=s.frames();const t=performance.now();while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<200000)await kl();};});
 for(const [kto,v,przy] of [["nao",3.4,1],["nao",1.4,1]]){
  const r=await g.page.evaluate(async([kto,v])=>{const s=window.__seki;s.view(null);await s.tilesAt(674,36);s.teleport(674,36,0);s.step(4);await gotowe();s.step(4);const w=[...s.session.sim.world];const h=w.find(e=>e.view?.cast===kto);
   if(!h)return{brak:w.filter(e=>e.view&&Math.hypot(e.position.x-434,e.position.z+99)<40&&(e.view.cast||e.view.kind)&&e.view.kind!=='crowd').map(e=>(e.view.cast??e.view.kind)+' '+e.position.x.toFixed(0)+' '+e.position.z.toFixed(0))};
   const x0=674.2,z0=41.4,y=h.position.y;s.activity(h.id,null);const yaw=-Math.PI/2,pics=[];
   const put=(i)=>{h.position.x=x0+Math.sin(yaw)*v*i/60;h.position.z=z0+Math.cos(yaw)*v*i/60;h.position.y=y;h.yaw=yaw;h.velocity??={x:0,y:0,z:0};h.velocity.x=Math.sin(yaw)*v;h.velocity.z=Math.cos(yaw)*v;h.velocity.y=0;h.activity=undefined;};
   for(let i=0;i<=80;i+=2){put(i);s.step(1);put(i+1);s.step(1);put(i+2);const p=h.position;const c=true?0.62:0.95;
    s.view({x:p.x-2.1,y:p.y+c+0.15,z:p.z+0.5},{x:p.x,y:p.y+c,z:p.z});const od=s.frames();while(s.frames()<=od)await kl();if(i===60||i===72)pics.push(s.capture());}
   return{pics,at:[x0,y,z0]};},[kto,v]);
  console.log(kto,v,JSON.stringify({...r,pics:r.pics?.length}));
  (r.pics??[]).forEach((p,i)=>writeFileSync(`${K}/r3-gra-${kto}-${v}-${i}.png`,Buffer.from(p.slice(p.indexOf(',')+1),'base64')));
 }
} finally{await g.stop();}
