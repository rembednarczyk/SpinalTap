import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync } from 'node:fs';
const O='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/';
const g = await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/dist-po','weather=clear&crowd=off&traffic=off',{w:1280,h:720,godzina:13});
const p=g.page; const save=(n,u)=>{writeFileSync(O+n+'.png',Buffer.from(u.slice(u.indexOf(',')+1),'base64'));console.log(n)};
try {
  await p.evaluate(()=>{ const s=window.__seki; globalThis.__kadr=null;
    const {inventory:inv,equipment,ammo}=s.session.saves.snapshot().domain;
    const w=(uid,def,loaded)=>({uid,def,rarity:'common',level:1,loaded,mods:{}});
    s.jump({inventory:{...inv,items:[...inv.items,w('i89','unity9',12),w('i90','tessen_ar5',30),w('i92','shirasaya',0)],nextUid:94},equipment:{...equipment,secondary:'i89',primary:'i90',melee:'i92',active:'secondary'},ammo:{...ammo,'9mm':48}});
    s.teleport(321.5,-73.3,3.4); s.step(5);
    globalThis.cap=async(view)=>{ const kl=()=>new Promise(r=>requestAnimationFrame(r)); if(view)s.view(view[0],view[1]);else s.view(null); const od=s.frames(),t=performance.now(); while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<120000)await kl(); return s.capture(); };
    globalThis.rel=(fwd,right,up,tup,fov)=>{const e=s.session.sim.player(),q=e.position,y=e.yaw,f=[Math.sin(y),Math.cos(y)],r=[Math.cos(y),-Math.sin(y)];return [{x:q.x+f[0]*fwd+r[0]*right,y:q.y+up,z:q.z+f[1]*fwd+r[1]*right},{x:q.x,y:q.y+tup,z:q.z}]};
  });
  const info=()=>p.evaluate(()=>{const s=window.__seki,e=s.session.sim.player();return JSON.stringify({c:{...e.combatant,stats:0},pos:e.position,yaw:e.yaw,st:s.state().cameraMode})});
  console.log(await info());
  await p.evaluate(()=>{const s=window.__seki,e=s.session.sim.player(); if(!e.combatant.holstered) s.step(1,{toggleWeapon:true}); for(let i=0;i<60;i++)s.step(1);});
  console.log(await info());
  save('g1', await p.evaluate(()=>cap()));
  save('g2', await p.evaluate(()=>cap(rel(-1.5,-0.9,1.35,1.1))));
  await p.evaluate(()=>{const s=window.__seki; s.view(null); for(let i=0;i<48;i++)s.step(1,{moveZ:1,sprint:true});});
  save('g3', await p.evaluate(()=>cap(rel(-1.9,1.2,1.4,0.95))));
  await p.evaluate(()=>{const s=window.__seki; for(let i=0;i<60;i++)s.step(1); s.step(1,{toggleWeapon:true}); for(let i=0;i<9;i++)s.step(1);});
  console.log(await info());
  save('g4', await p.evaluate(()=>cap(rel(0.9,1.5,1.2,1.0))));
  const en=await p.evaluate(()=>{const s=window.__seki,q=s.session.sim.player().position; const a=[...s.session.sim.world].filter(e=>e.view?.kind==='enemy').map(e=>({id:e.id,v:e.view,x:e.position.x,y:e.position.y,z:e.position.z,yaw:e.yaw,d:Math.hypot(e.position.x-q.x,e.position.z-q.z),w:e.combatant?.weapon,h:e.combatant?.holstered})).sort((a,b)=>a.d-b.d); return a.slice(0,6)});
  console.log(JSON.stringify(en));
  if(en[0]) { await p.evaluate((e)=>{const f=[Math.sin(e.yaw),Math.cos(e.yaw)],r=[f[1],-f[0]]; globalThis.ev=[{x:e.x-f[0]*1.6+r[0]*1.3,y:e.y+1.4,z:e.z-f[1]*1.6+r[1]*1.3},{x:e.x,y:e.y+1,z:e.z}];},en[0]); save('g5', await p.evaluate(()=>cap(ev))); }
  else save('g5', await p.evaluate(()=>cap(rel(1.6,-1.1,1.3,1.0))));
  const ok=await p.evaluate(()=>{const s=window.__seki; s.view(null); const e=s.session.sim.player(); if(!e.combatant.holstered)s.step(1,{toggleWeapon:true}); for(let i=0;i<40;i++)s.step(1); return s.seatInNearestCar()});
  console.log('auto',ok);
  save('g6', await p.evaluate(()=>cap(rel(-0.3,-2.6,1.55,0.95))));
} finally { await g.stop(); }
