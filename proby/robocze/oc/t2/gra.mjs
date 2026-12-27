import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const out='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/oc/t2';
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/tulow2/dist-po','weather=clear&quality=medium',{godzina:12});
const zap=(n,png)=>{writeFileSync(`${out}/g-${n}.png`,Buffer.from(png.slice(png.indexOf(',')+1),'base64'));console.log(n)};
try{
 await g.page.evaluate(()=>{const s=window.__seki;window.kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  window.gotowe=async()=>{let od=s.frames();while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0))await kl();};
  window.krok=async(n,i)=>{for(let k=0;k<n;k++){s.step(2,i);const od=s.frames();while(s.frames()<=od)await kl();}};});
 const info=await g.page.evaluate(async()=>{const s=window.__seki;s.view(null);s.teleport(424,-99,Math.PI/2);s.step(2);await gotowe();
  const w=[...s.session.sim.world].filter(e=>e.view&&e.view.cast);return w.map(e=>[e.id,e.view.cast,e.position.x.toFixed(1),e.position.z.toFixed(1)].join(' '));});
 console.log(info.join('; '));
 const r=await g.page.evaluate(async()=>{const s=window.__seki;const sim=s.session.sim;const all=()=>[...sim.world];
  const h=all().find(e=>e.view?.cast==='hina'); if(!h) return {brak:all().filter(e=>e.view).map(e=>JSON.stringify(e.view)).slice(0,20)};
  const pics=[];
  const bok=(e)=>{const f=e.yaw;const sx=Math.cos(f),sz=-Math.sin(f);s.view({x:e.position.x-sx*2.6-Math.sin(f)*0.6,y:e.position.y+1.1,z:e.position.z-sz*2.6-Math.cos(f)*0.6},{x:e.position.x,y:e.position.y+0.75,z:e.position.z});};
  s.view(null);
  if(s.state().dialogue) pics.push(['dialog',s.capture()]);
  // strzał obok niej
  const p=sim.player(); let v=[];
  s.step(1,{toggleWeapon:true}); s.step(40); s.step(2,{fire:true}); s.step(2); s.step(2,{fire:true});
  for(let i=0;i<60;i++){ await krok(4,{}); const sp=Math.hypot(h.velocity?.x??0,h.velocity?.z??0); v.push(sp.toFixed(1)); if(sp>3) break; }
  await krok(12,{}); 
  for(const n of ['hina1','hina2']){bok(h); await krok(1,{}); await gotowe(); bok(h); await krok(1,{}); await kl(); pics.push([n,s.capture()]); await krok(5,{});}
  return {v,pics,crowd:h.crowd?JSON.stringify(h.crowd).slice(0,200):null};});
 console.log(JSON.stringify({v:r.v,brak:r.brak,crowd:r.crowd})); for(const [n,p] of r.pics??[]) zap(n,p);
 for(const [n,i] of [['seki-chod',{moveZ:0.4}],['seki-bieg',{moveZ:1}],['seki-sprint',{moveZ:1,sprint:true}]]){
  const png=await g.page.evaluate(async(i)=>{const s=window.__seki;s.view(null);s.teleport(330,-87,Math.PI/2+0.24);s.step(1);await gotowe();await krok(38,i);await kl();const p=s.capture();return p;},i); zap(n,png);}
} finally{await g.stop();}
