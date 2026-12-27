import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const O=import.meta.dirname;
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/tulow2/dist-po','weather=clear&quality=medium',{godzina:13});
const zap=(n,p)=>{writeFileSync(`${O}/gra-${n}.png`,Buffer.from(p.slice(p.indexOf(',')+1),'base64'));console.log('kadr',n);};
try{
 await g.page.evaluate(()=>{const s=window.__seki;window.kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  window.nast=async(k=0)=>{const od=s.frames();while(s.frames()<=od+k)await kl();};
  window.gotowe=async()=>{const od=s.frames(),t=performance.now();while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<200000)await kl();};});
 // 1-2: Seki biegnie ulicą, dzień z tyłu-boku i noc z przodu; 3-6 przechodnie idący sami
 for(const [n,h,bok] of [['seki-dzien',13,1],['seki-noc',21,0]]){
  const p=await g.page.evaluate(async({h,bok})=>{const s=window.__seki;s.view(null);s.jump({clock:{seconds:h*3600}});s.teleport(330,-87,Math.PI/2+0.24);s.step(1);await gotowe();
   for(let i=0;i<26;i++){s.step(4,{moveZ:1});await nast();}
   const p=s.state().player;s.view(bok?{x:p.x-1.6,y:p.y+1.4,z:p.z-2.8}:{x:p.x+3.0,y:p.y+1.3,z:p.z-1.2},{x:p.x,y:p.y+0.9,z:p.z});await nast(1);return s.capture();},{h,bok});
  zap(n,p);
 }
 const uz=[];
 for(let i=0;i<4;i++){
  const r=await g.page.evaluate(async({uz,h})=>{const s=window.__seki;s.view(null);s.jump({clock:{seconds:h*3600}});s.teleport(330,-87,Math.PI/2);s.step(4);await gotowe();s.step(30);await nast();
   const pl=s.state().player;const w=[...s.session.sim.world];
   const v=e=>Math.hypot(e.velocity?.x??0,e.velocity?.z??0);
   const l=w.filter(e=>e.view&&e.position&&v(e)>0.8&&v(e)<7&&!e.vehicle&&!/car|tram|drone|vehicle/i.test(String(e.view.kind??e.view.mesh??''))).map(e=>({e,d:Math.hypot(e.position.x-pl.x,e.position.z-pl.z)})).filter(o=>o.d>1&&o.d<45).sort((a,b)=>a.d-b.d);
   const opis=l.slice(0,25).map(o=>JSON.stringify(o.e.view).slice(0,120)+' v'+v(o.e).toFixed(1)+' d'+o.d.toFixed(0));
   const o=l.find(o=>!uz.includes(o.e.id));if(!o)return{opis,brak:1,klucze:Object.keys(w[1]??{})};
   const e=o.e;for(let i=0;i<20;i++){s.step(4);const p=e.position,vx=e.velocity.x,vz=e.velocity.z,m=Math.hypot(vx,vz)||1,fx=vx/m,fz=vz/m,b=uz.length%2;
     const a=b?1.6:-0.6,c=b?2.6:3.0;s.view({x:p.x+fx*a+fz*c,y:p.y+1.35,z:p.z+fz*a-fx*c},{x:p.x,y:p.y+0.9,z:p.z});await nast();}
   await nast(1);return{pic:s.capture(),id:e.id,opis,co:JSON.stringify(e.view),v:v(e)};},{uz,h:i<2?13:21});
  if(i===0||r.brak)console.log(r.opis.join('\n'),r.klucze??'');
  if(r.pic){uz.push(r.id);console.log(i,r.id,r.co,r.v);zap('p'+i,r.pic);}else uz.push(null);
 }
}catch(e){console.log('blad',e.message.slice(0,600));}finally{await g.stop();}
