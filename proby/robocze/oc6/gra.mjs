import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const [ver,godz,list]=process.argv.slice(2);
const g=await gra(`/tmp/claude-0/s/999399459739/scratchpad/tulow2/dist-${ver}`,'weather=clear&quality=medium',{godzina:+godz,w:1920,h:1080});
try{
 await g.page.evaluate(()=>{const s=window.__seki;window.kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  window.gotowe=async()=>{let od=s.frames();const t=performance.now();while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<200000)await kl();};});
 for(const it of list.split(',')){ const [kto,v]=it.split(':');
  const r=await g.page.evaluate(async([kto,v])=>{const s=window.__seki;s.view(null);
   let h=[...s.session.sim.world].find(e=>e.view?.cast===kto); if(!h) return {brak:[...s.session.sim.world].filter(e=>e.view?.cast).map(e=>e.view.cast+' '+e.position.x.toFixed(0)+' '+e.position.z.toFixed(0))};
   const X=h.position.x,Z0=h.position.z-1.2; await s.tilesAt(X,Z0);s.teleport(X-1,Z0-5,0);s.step(4);await gotowe();s.step(4);
   h=[...s.session.sim.world].find(e=>e.view?.cast===kto); const hana=[...s.session.sim.world].find(e=>e.view?.cast==='hana');
   if(!h)return{brak2:[X,Z0,...[...s.session.sim.world].filter(e=>e.view?.cast).map(e=>e.view.cast+' '+e.position.x.toFixed(0)+' '+e.position.z.toFixed(0))]};s.activity(h.id,null);const y=h.position.y,_=(hana&&Math.hypot(hana.position.x-X,hana.position.z-Z0)<30)?0:0;const yaw=-Math.PI/2,pics=[];
   const put=(i)=>{h.position.x=X+Math.sin(yaw)*v*i/60;h.position.z=Z0+Math.cos(yaw)*v*i/60;h.position.y=y;h.yaw=yaw;h.velocity??={x:0,y:0,z:0};h.velocity.x=Math.sin(yaw)*v;h.velocity.z=Math.cos(yaw)*v;h.velocity.y=0;h.activity=undefined;};
   put(0);s.step(1);s.view({x:X+3.6,y:y+1.6,z:Z0},{x:X,y:y+.9,z:Z0});await gotowe();
   for(let i=0;i<=90;i+=2){put(i);s.step(1);put(i+1);s.step(1);put(i+2);const p=h.position;
    s.view({x:p.x+3.6,y:p.y+1.5,z:p.z+.6},{x:p.x,y:p.y+.85,z:p.z});const od=s.frames();while(s.frames()<=od)await kl();if(i>=62&&i%4===2)pics.push(s.capture());}
   return{pics,at:[h.position.x,y,h.position.z]};},[kto,+v]);
  console.log(it,JSON.stringify({...r,pics:r.pics?.length}));
  (r.pics??[]).forEach((p,i)=>writeFileSync(`g-${ver}-${godz}-${kto}-${v}-${i}.png`,Buffer.from(p.slice(p.indexOf(',')+1),'base64')));
 }
} finally{await g.stop();}
