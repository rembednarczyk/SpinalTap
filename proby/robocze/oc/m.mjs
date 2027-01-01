const { gra } = await import('/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs');import { writeFileSync } from 'node:fs';
const O=process.argv[2]+'/',g=await gra('/root/wzor-seki/wejscie/dist-po','look=full',{godzina:13,w:800,h:900});
const A=Math.PI,U={
 stoi:{k:[40,{}],kat:.45,r:1.7,y:1.45,c:1.05},
 sprintprzod:{k:[66,{moveZ:1,sprint:true}],kat:-.5,r:2.2,y:1.45,c:1.0},
 celuje:{k:[60,{aim:true}],kat:.5,r:2.0,y:1.45,c:1.05},
 biegtyl:{k:[72,{moveZ:1}],kat:A-.3,r:1.9,y:1.6,c:1.15},
 kucatyl:{k:[60,{crouch:true}],kat:A-.6,r:2.3,y:1.3,c:.65}};
try{
 await g.page.evaluate(()=>{const q=window.__seki,{inventory:inv,equipment}=q.session.saves.snapshot().domain;q.jump({clock:{seconds:13*3600},inventory:{...inv,items:[...inv.items,{uid:'i95',def:'hebi_jacket',rarity:'common',level:1,condition:100}],nextUid:96},equipment:{...equipment,torso:'i95'}});q.step(2)});
 const uj=async(n,u,auto)=>{const [p,s]=await g.page.evaluate(async({k,kat,r,y,c,auto})=>{const q=window.__seki,raf=()=>new Promise(r=>requestAnimationFrame(()=>r())),gr=()=>{if(q.state().screen==='paused')q.session.resume()};
  const pl=()=>{const e=q.session.sim.player();return {...e.position,x:e.position.x,y:e.position.y,z:e.position.z,w:e.yaw}};
  if(auto){await q.tilesAt(312,44);q.teleport(312,44);gr();q.step(3);q.setPaused(false);if(!q.seatInNearestCar())throw new Error('brak auta');q.setPaused(true);gr();q.step(4)}
  else{q.teleport(319.0634,-82.9986,.24613);gr();q.step(30)}
  const kam=()=>{const p=pl(),w=(auto?p.w:.24613)+kat;q.view({x:p.x+Math.sin(w)*r,y:p.y+y,z:p.z+Math.cos(w)*r},{x:p.x,y:p.y+c,z:p.z})};
  globalThis.__kadr={fov:42*Math.PI/180,przes:0};kam();let f=q.frames();while(!(q.frames()>f+1&&q.citySettled()&&q.modelsLoading()===0))await raf();
  for(let i=0;i<k[0];i+=4){gr();f=q.frames();q.step(4,k[1]);kam();do{await raf()}while(q.frames()===f)}
  return [q.capture(),JSON.stringify(pl())]},{...u,auto});
  writeFileSync(O+n+'.png',Buffer.from(p.slice(p.indexOf(',')+1),'base64'));console.log(n,s)};
 for(const n in U) await uj(n,U[n],false);
 await uj('auto',{k:[8,{}],kat:.6,r:2.3,y:1.5,c:.95},true);
}catch(e){console.log('BŁĄD',e.stack)}finally{await g.stop()}
