import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const O=import.meta.dirname;
const g=await gra('/tmp/claude-0/s/999399459739/scratchpad/tulow2/dist-po','weather=clear&quality=medium',{godzina:13});
const zap=(n,p)=>{writeFileSync(`${O}/gra-${n}.png`,Buffer.from(p.slice(p.indexOf(',')+1),'base64'));console.log('kadr',n);};
try{
 await g.page.evaluate(()=>{const s=window.__seki;window.kl=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  window.nast=async(k=0)=>{const od=s.frames();while(s.frames()<=od+k)await kl();};
  window.gotowe=async()=>{const od=s.frames(),t=performance.now();while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<200000)await kl();};});
 for(const [n,h,bok] of [['seki-dzien',13,0],['seki-noc',21,1]]){
  zap(n,await g.page.evaluate(async({h,bok})=>{const s=window.__seki;s.view(null);s.jump({clock:{seconds:h*3600}});s.teleport(330,-87,Math.PI/2+0.24);s.step(1);await gotowe();
   for(let i=0;i<27;i++){s.step(4,{moveZ:1});await nast();}
   const p=s.state().player;s.view(bok?{x:p.x+0.6,y:p.y+1.3,z:p.z-2.6}:{x:p.x+2.6,y:p.y+1.3,z:p.z-0.8},{x:p.x,y:p.y+0.95,z:p.z});await nast(1);return s.capture();},{h,bok}));
 }
 const uz=[];
 for(let i=0;i<4;i++){
  const r=await g.page.evaluate(async({uz,h,i})=>{const s=window.__seki;s.view(null);s.jump({clock:{seconds:h*3600}});s.teleport(330,-87,Math.PI/2);s.step(4);await gotowe();s.step(30);await nast();
   const pl=s.state().player;const w=[...s.session.sim.world];
   const v=e=>Math.hypot(e.velocity?.x??0,e.velocity?.z??0);
   const all=w.filter(e=>e.view&&e.position&&!e.vehicle&&!/car|tram|drone|vehicle/i.test(String(e.view.kind??''))).map(e=>({e,d:Math.hypot(e.position.x-pl.x,e.position.z-pl.z)})).filter(o=>o.d>1&&o.d<60).sort((a,b)=>a.d-b.d);
   const l=all.filter(o=>v(o.e)>0.8&&v(o.e)<7);
   const opis=l.slice(0,40).map(o=>JSON.stringify(o.e.view).slice(0,260)+' v'+v(o.e).toFixed(1)+' d'+o.d.toFixed(0));
   const jas=e=>{const m=/#([0-9a-f]{6})/i.exec(JSON.stringify(e.view.dress??e.view.look??e.view));if(!m)return 0;const n=parseInt(m[1],16);return (n>>16)+((n>>8)&255)+(n&255)>420?1:0;};
   const o=l.filter(o=>!uz.includes(o.e.id)).sort((a,b)=>jas(b.e)-jas(a.e)||a.d-b.d)[0];if(!o)return{opis,brak:1};
   const e=o.e;for(let k=0;k<24+i*2;k++){s.step(3);const p=e.position,vx=e.velocity.x,vz=e.velocity.z,m=Math.hypot(vx,vz)||1,fx=vx/m,fz=vz/m;
     const a=2.0,c=i%2?0.5:-0.7;s.view({x:p.x+fx*a+fz*c,y:p.y+1.25,z:p.z+fz*a-fx*c},{x:p.x,y:p.y+0.95,z:p.z});await nast();}
   await nast(1);return{pic:s.capture(),id:e.id,opis,co:JSON.stringify(e.view),v:v(e)};},{uz,h:i<3?13:21,i});
  if(i===0||r.brak)console.log(r.opis.join('\n'));
  if(r.pic){uz.push(r.id);console.log(i,r.id,r.co,r.v);zap('p'+i,r.pic);}
 }
}catch(e){console.log('blad',e.message.slice(0,600));}finally{await g.stop();}
