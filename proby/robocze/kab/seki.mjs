import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync } from 'node:fs';
const out=process.argv[3]; const g=await gra(process.argv[2],'weather=clear&crowd=off&traffic=off',{w:1280,h:720,godzina:13}); const p=g.page;
try{
 await p.evaluate(()=>{const s=window.__seki; globalThis.__kadr=null;
  globalThis.arm=(pr,me)=>{const {inventory:inv,equipment,ammo}=s.session.saves.snapshot().domain; const w=(uid,def,loaded)=>({uid,def,rarity:'common',level:1,loaded,mods:{}});
   s.jump({inventory:{...inv,items:[...inv.items.filter(i=>!/^i9\d\d$/.test(i.uid)),w('i901','unity9',12),w('i902',pr,6),w('i903',me,0)],nextUid:950},equipment:{...equipment,secondary:'i901',primary:'i902',melee:'i903',active:'secondary'},ammo:{...ammo,'9mm':48}}); s.step(5); s.teleport(386,-22,2.5); s.step(5);
   if(!s.session.sim.player().combatant.holstered) s.step(1,{toggleWeapon:true}); s.step(90); return JSON.stringify(s.session.sim.player().combatant)};
  globalThis.cap=async(f,r,u,t)=>{const e=s.session.sim.player(),q=e.position,F=[Math.sin(e.yaw),Math.cos(e.yaw)],R=[F[1],-F[0]];
   s.view({x:q.x+F[0]*f+R[0]*r,y:q.y+u,z:q.z+F[1]*f+R[1]*r},{x:q.x,y:q.y+t,z:q.z}); const kl=()=>new Promise(r=>requestAnimationFrame(r)); const od=s.frames(),T=performance.now(); while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-T<120000)await kl(); return [s.capture(),e.position.y,JSON.stringify(e.combatant)]};});
 const save=async(n,a)=>{const [u,y,c]=await p.evaluate(a=>cap(...a),a); writeFileSync(`${out}/${n}.png`,Buffer.from(u.slice(u.indexOf(',')+1),'base64'));console.log(n,y,c)};
 const B=process.argv[4]?Number(process.argv[4]):0;
 console.log(await p.evaluate(()=>arm('tessen_ar5','shirasaya')));
 await save('s1-stoi',[-1.7,.9,.3+B,.0+B]);
 await p.evaluate(()=>__seki.step(50,{moveZ:1,sprint:true})); await save('s2-bieg',[-1.6,-1.1,.3+B,0+B]);
 await p.evaluate(()=>__seki.step(60)); await p.evaluate(()=>{const s=__seki; s.step(1,{toggleWeapon:true}); s.step(9)}); await save('s3-dobycie',[.5,1.6,.3+B,.0+B]);
 console.log(await p.evaluate(()=>arm('raijin12','baton')));
 await save('s4-przod',[1.7,-.9,.3+B,0+B]);
 const eb=await p.evaluate(()=>[...__seki.session.sim.world].filter(e=>e.combatant?.weapon==='baton'&&!e.player).map(e=>[e.id,e.position.x,e.position.y,e.position.z,e.yaw,e.activity,e.combatant.holstered])); console.log(JSON.stringify(eb.slice(0,8)));
 await save('s5-tyl',[-1.5,-1.1,.3+B,0+B]);
 await p.evaluate(()=>__seki.step(60,{crouch:true})); await save('s6-kuca',[-.9,1.5,.1+B,-.2+B]);
}finally{await g.stop();}
