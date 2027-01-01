// node gra3.mjs <dist> <outdir> : Hebi z pm przy myjni, w tej samej postawie co w ocenie
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist,out]=process.argv.slice(2); mkdirSync(out,{recursive:true});
const g = await gra(dist,'weather=clear&crowd=off&traffic=off',{w:1280,h:720,godzina:13});
const p=g.page; const save=(n,u)=>{writeFileSync(`${out}/${n}.png`,Buffer.from(u.slice(u.indexOf(',')+1),'base64'));console.log(n)};
try {
  await p.evaluate(()=>{ const s=window.__seki; globalThis.__kadr=null; s.teleport(386,-22,2.5); s.step(5);
    globalThis.cap=async(view)=>{ const kl=()=>new Promise(r=>requestAnimationFrame(r)); s.view(view[0],view[1]); const od=s.frames(),t=performance.now(); while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<120000)await kl(); return s.capture(); }; });
  const en=await p.evaluate(()=>{const s=window.__seki,q=s.session.sim.player().position; return [...s.session.sim.world].filter(e=>e.view?.kind==='enemy').map(e=>({id:e.id,v:e.view,x:e.position.x,y:e.position.y,z:e.position.z,yaw:e.yaw,d:Math.round(Math.hypot(e.position.x-q.x,e.position.z-q.z)),w:e.combatant?.weapon,h:e.combatant?.holstered,act:e.activity,eng:e.combatant?.engaged,pos:e.posture,mel:e.melee&&{p:e.melee.phase,g:e.melee.guard},hp:e.health,look:e.appearance,keys:Object.keys(e).join()})).sort((a,b)=>a.d-b.d).slice(0,6)});
  for(const e of en)console.log(JSON.stringify(e));
  const e=en.find(x=>Math.abs(x.x-392.5)<.6&&Math.abs(x.z+30.6)<1)??en[0];
  const K=[['g-tyl',-1.5,1.5,1.4,1],['g-bok',-.1,1.25,1.2,1],['g-przod',1.3,.9,1.2,1],['g-lewy',-.3,-1.4,1.25,1]];
  for(const [n,f,r,u,t] of K) save(n,await p.evaluate(([e,f,r,u,t])=>{const F=[Math.sin(e.yaw),Math.cos(e.yaw)],R=[F[1],-F[0]];return cap([{x:e.x+F[0]*f+R[0]*r,y:e.y+u,z:e.z+F[1]*f+R[1]*r},{x:e.x,y:e.y+t,z:e.z}]);},[e,f,r,u,t]));
} finally { await g.stop(); }
