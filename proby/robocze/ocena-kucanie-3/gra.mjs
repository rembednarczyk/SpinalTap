import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync } from 'node:fs';
const g = await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/dist-po','weather=clear&crowd=off&traffic=off',{w:1280,h:720,godzina:13});
const p=g.page; const save=(n,u)=>{writeFileSync('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-kucanie-3/'+n+'.png',Buffer.from(u.slice(u.indexOf(',')+1),'base64'));console.log(n)};
try {
  await p.evaluate(()=>{ const s=window.__seki; globalThis.__kadr=null; s.teleport(316.5,-80,3.4); s.step(5);
    const kl=()=>new Promise(r=>requestAnimationFrame(r));
    globalThis.cap=async(view)=>{ if(view)s.view(view[0],view[1]);else s.view(null); const od=s.frames(),t=performance.now(); while(!(s.frames()>od+1&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<120000)await kl(); return s.capture(); };
    globalThis.rel=(fwd,right,up,tup)=>{const e=s.session.sim.player(),q=e.position,y=e.yaw,f=[Math.sin(y),Math.cos(y)],r=[Math.cos(y),-Math.sin(y)];return [{x:q.x+f[0]*fwd+r[0]*right,y:q.y+up,z:q.z+f[1]*fwd+r[1]*right},{x:q.x,y:q.y+tup,z:q.z}]};
    // co krok symulacji klatka obrazu, zeby animacja szla jak w grze
    globalThis.go=async(n,o)=>{for(let i=0;i<n;i++){s.step(1,o);if(i%3===2)await kl();}};
  });
  const info=async(n)=>console.log(n,await p.evaluate(()=>{const e=window.__seki.session.sim.player();return JSON.stringify({pos:e.position,yaw:e.yaw,c:e.crouch??e.body?.crouch})}));
  const r=(o,n)=>p.evaluate(([o,n])=>go(n,{crouch:true,...o}),[o,n]);
  await r({},50); await r({moveX:1},50); await info('prawo'); save('g1',await p.evaluate(()=>cap()));
  await r({moveX:-1},50); await info('lewo'); save('g2',await p.evaluate(()=>cap(rel(1.9,1.4,1.1,.6))));
  await r({moveZ:-1},52); await info('tyl'); save('g3',await p.evaluate(()=>cap(rel(0,2.3,.9,.6))));
  await r({moveZ:1,moveX:1},45); await info('skos'); save('g4',await p.evaluate(()=>cap(rel(-1.9,1.2,1.1,.6))));
  await r({},50); save('g5',await p.evaluate(()=>cap(rel(1.9,1.4,1.1,.6))));
  await r({moveZ:1},47); await info('przod'); save('g6',await p.evaluate(()=>cap(rel(0,2.3,.9,.6))));
} finally { await g.stop(); }
