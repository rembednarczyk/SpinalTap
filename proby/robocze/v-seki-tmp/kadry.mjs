// <dist> <prefiks> <param> <zestaw>
const { gra } = await import('/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs');import { writeFileSync } from 'node:fs';
const [,,dist,pre,par,zest]=process.argv;const g=await gra(dist,'look=full'+par,{godzina:13,w:640,h:720});const A=Math.PI;
const ALL={
 fpppistol:{fpp:1,k:[60,{}],slot:['secondary','unity9']},
 fppkarabin:{fpp:1,k:[60,{}],slot:['primary','tessen_ar5']},
 fppceluj:{fpp:1,k:[60,{aim:true}],slot:['primary','tessen_ar5']},
 rannastoi:{hp:.15,k:[80,{}],kat:.5,r:2.2,y:1.4,c:.9},
 rannaidzie:{hp:.15,k:[90,{moveZ:1}],kat:-.6,r:2.2,y:1.4,c:.9},
 stoi:{k:[40,{}],kat:.45,r:1.9,y:1.4,c:.95}};
try{for(const n of zest.split(',')){const u=ALL[n];
 const r=await g.page.evaluate(async(u)=>{const q=window.__seki,raf=()=>new Promise(r=>requestAnimationFrame(()=>r())),gr=()=>{if(q.state().screen==='paused')q.session.resume()};
  const d=q.session.saves.snapshot().domain;globalThis.__inv??=d.inventory;globalThis.__eq??=d.equipment;const dom={clock:{seconds:13*3600}};
  if(u.slot){dom.inventory={...globalThis.__inv,items:[...globalThis.__inv.items,{uid:'i95',def:u.slot[1],rarity:'common',level:1,condition:100}],nextUid:96};dom.equipment={...globalThis.__eq,[u.slot[0]]:'i95',active:u.slot[0]}}
  q.jump(dom);q.step(2);q.teleport(319.0634,-82.9986,.24613);gr();q.step(10);
  const e=()=>q.session.sim.player();if(u.hp){const h=e().health;h.current=h.max*u.hp}
  if(u.fpp&&!globalThis.__fpp){q.step(1,{toggleCamera:true});globalThis.__fpp=1}
  if(!u.fpp&&globalThis.__fpp){q.step(1,{toggleCamera:true});globalThis.__fpp=0}
  if(u.slot){gr();q.step(1,{weaponSlot:u.slot[0]==='primary'?1:2});q.step(50)}
  const kam=()=>{if(u.fpp){q.view(null);globalThis.__kadr=null;return}const p=e().position,w=.24613+u.kat;globalThis.__kadr={fov:42*Math.PI/180,przes:0};q.view({x:p.x+Math.sin(w)*u.r,y:p.y+u.y,z:p.z+Math.cos(w)*u.r},{x:p.x,y:p.y+u.c,z:p.z})};
  kam();let f=q.frames();while(!(q.frames()>f+1&&q.citySettled()&&q.modelsLoading()===0))await raf();
  for(let i=0;i<u.k[0];i+=4){gr();f=q.frames();q.step(4,u.k[1]);if(u.hp){const h=e().health;h.current=h.max*u.hp}kam();do{await raf()}while(q.frames()===f)}
  return [q.capture(),JSON.stringify({hp:e().health,st:q.state()}).slice(0,300)]},u);
 writeFileSync(process.env.K+'/'+pre+n+'.png',Buffer.from(r[0].slice(r[0].indexOf(',')+1),'base64'));console.log(n,r[1])}
 console.log(await g.page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name).filter(n=>/seki\.vrm/.test(n)).join(' ')));
}catch(e){console.log('BŁĄD',e.stack)}finally{await g.stop()}
