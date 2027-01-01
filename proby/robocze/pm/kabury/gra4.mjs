// node gra4.mjs <dist> <outdir> [parametry]: jak gra3, do tego zrzut siatek strażnika z gry (dump.json) do liczenia poza grą
import { gra } from './libg.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist,out,par='']=process.argv.slice(2); mkdirSync(out,{recursive:true});
const g = await gra(dist,'weather=clear&crowd=off&traffic=off'+par,{w:1280,h:720,godzina:13});
const p=g.page; const save=(n,u)=>{writeFileSync(`${out}/${n}.png`,Buffer.from(u.slice(u.indexOf(',')+1),'base64'));console.log(n)};
try {
  await p.evaluate(()=>{ const s=window.__seki; globalThis.__kadr=null; s.teleport(386,-22,2.5); s.step(5);
    globalThis.cap=async(view)=>{ const kl=()=>new Promise(r=>requestAnimationFrame(r)); s.view(view[0],view[1]); const od=s.frames(),t=performance.now(); while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<120000)await kl(); return s.capture(); }; });
  const e=await p.evaluate(()=>{const s=window.__seki; return [...s.session.sim.world].filter(e=>e.id===262580162).map(e=>({x:e.position.x,y:e.position.y,z:e.position.z,yaw:e.yaw}))[0]});
  console.log(JSON.stringify(e));
  const K=[['g-tyl',-1.5,1.5,1.4,1],['g-bok',-.1,1.25,1.2,1],['g-przod',1.3,.9,1.2,1]];
  for(const [n,f,r,u,t] of K) { save(n,await p.evaluate(([e,f,r,u,t])=>{const F=[Math.sin(e.yaw),Math.cos(e.yaw)],R=[F[1],-F[0]];return cap([{x:e.x+F[0]*f+R[0]*r,y:e.y+u,z:e.z+F[1]*f+R[1]*r},{x:e.x,y:e.y+t,z:e.z}]);},[e,f,r,u,t]));
    const d=await p.evaluate(([e,full])=>{ const sc=__cam.getScene(); const A=(x)=>x?Array.from(x):null; const o=[]; const sk=new Map();
      for(const m of sc.meshes){ if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue; const q=m.getAbsolutePosition(); if(Math.hypot(q.x-e.x,q.z-e.z)>1)continue;
        const T=m.skeleton.getTransformMatrices(m); 
        o.push({name:m.name,vis:m.isVisible,mat:m.material?.name,geo:m.geometry?.id,w:A(m.getWorldMatrix().m),T:A(T),scal:m.overlayColor?0:0,...(full?{bones:m.skeleton.bones.map(b=>b.name),at:A(m.getVerticesData('position')),no:A(m.getVerticesData('normal')),bi:A(m.getVerticesData('matricesIndices')),bw:A(m.getVerticesData('matricesWeights')),ix:A(m.getIndices()),sub:m.subMeshes.map(s=>[s.indexStart,s.indexCount])}:{})}); }
      return JSON.stringify({vp:A(sc.getTransformMatrix().m),cam:A(__cam.globalPosition.asArray()),q:document.location.search,lod:null,meshes:o}); },[e,n==='g-tyl']);
    writeFileSync(`${out}/${n}.json`,d); console.log(d.length); }
} finally { await g.stop(); }
