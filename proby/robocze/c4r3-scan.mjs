import { writeFileSync } from "node:fs";
const { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/cien-c4/tools/zdjecia/src/game.ts");
const scena = (page, z) => page.evaluate(async (z) => {
  let w; const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const { seki } = z; const last = window.__stand, far = !last || Math.hypot(last.x - seki.x, last.z - seki.z) > 60;
  if (far) await s.tilesAt(seki.x, seki.z);
  s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1);
  if (far) { s.jump({}); while (s.state().screen !== "playing") await kl(); s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1); }
  s.step(z.kroki ?? 12); s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1);
  window.__stand = { x: seki.x, z: seki.z }; w = s.session.sim.world;
  const spij = (o, g = 0) => { if (!o || typeof o !== "object" || g > 4) return null; if (o.streamedOut instanceof Set) return o.streamedOut; for (const k of ["streamer", "state", "spawner", "actors"]) { const r = o[k] && spij(o[k], g + 1); if (r) return r; } return null; };
  const spi = spij(s.session.sim) ?? spij(s.session.sim.streamer), precz = (e) => { spi?.add(e.id); w.remove(e); };
  for (const e of [...w].filter((e) => e.id >= 4400000 && e.id < 5000000)) precz(e);
  if (z.pusto) for (const e of [...w].filter((e) => e.view && !e.player && ["npc", "crowd", "enemy"].includes(e.view.kind) && Math.hypot(e.position.x - seki.x, e.position.z - seki.z) < z.pusto)) precz(e);
  let r = 7; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let i = 0;
  for (const o of z.obsada ?? []) { const y = o.y ?? s.session.sim.streamer?.ground?.heightAt?.(o.x, o.z) ?? 0, p = { x: o.x, y, z: o.z };
    w.add({ id: (window.__id = (window.__id ?? 4400000) + 1), position: p, prevPosition: { ...p }, yaw: o.yaw, prevYaw: o.yaw, pitch: 0, body: { radius: 0.38, height: 1.8 }, view: o.view, faction: "civilians", velocity: { x: 0, y: 0, z: 0 } }); i++; }
  s.session.render?.(1);
  return { n: i, spi: !!spi, y: s.state().player };
}, z);
const kadr = (page, k) => page.evaluate(async (k) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  window.__kadr = k.fov ? { fov: k.fov * Math.PI / 180, przes: k.przes ?? 0 } : null; s.view(k.oko, k.cel);
  const end = performance.now() + 200000, od = s.frames();
  while (!(s.frames() > od + (k.klatki ?? 2) && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > end) throw new Error("limit, modele " + s.modelsLoading()); await kl(); }
  return s.capture();
}, k);



const out=process.env.OUT,[q,...warianty]=process.argv.slice(2);
const Y=-Math.PI/2, V={gang:{kind:"enemy",preset:"ganger",look:3},corpo:{kind:"enemy",preset:"corpo",look:5},kaito:{kind:"npc",preset:"fixer",cast:"kaito"}};
const ob=(x,z,v)=>({x,z,yaw:Y,view:V[v]});
const sc={seki:{x:340,z:-83,yaw:Math.PI/2},pusto:25,obsada:[ob(345,-82.3,"gang"),ob(345,-83.6,"kaito"),ob(352,-82.0,"corpo"),ob(352,-84.2,"gang")]};
for(const w of warianty){
 const g=await openGame(process.env.DIST_PO,`weather=clear&crowd=off&traffic=off&quality=${q}${w==="dawne"?"&shading=dawne":""}`,13,[1280,720]),p=g.page;
 console.log(w,JSON.stringify(await scena(p,sc)));
 const k={oko:{x:341.5,y:1.5,z:-83},cel:{x:345,y:0.95,z:-83},fov:50,klatki:4};
 const zap=async(n,kk=k)=>{const b=await kadr(p,kk);writeFileSync(`${out}/${q}-${w}-${n}.png`,Buffer.from(b.slice(b.indexOf(",")+1),"base64"))};
 await zap("bez");
 console.log("scan",JSON.stringify(await p.evaluate(()=>{const s=window.__seki;let f=[];s.session.sim.bus?.on?.("ScanFocusChanged",(e)=>f.push(e));for(let i=0;i<20;i++)s.step(1,{scan:true});const u=s.state();return {f,keys:Object.keys(s.session),sim:Object.keys(s.session.sim).slice(0,30),ids:[...s.session.sim.world].filter(e=>e.id>=4400000&&e.id<5000000).map(e=>e.id)}})).slice(0,1500));
 const stan=()=>p.evaluate(()=>{const sc=window.__kamera.getScene();const m=sc.meshes.filter(x=>x.renderOutline&&x.isEnabled());const h={};for(const x of m){const k=x.outlineWidth.toFixed(4)+" "+x.outlineColor.toHexString();h[k]=(h[k]??0)+1}return h});
 await zap("skan",{...k,klatki:8}); console.log(JSON.stringify(await stan()));
 for(const [n,i,kk] of [["fokus5",0,k],["fokus12",2,{...k,cel:{x:352,y:0.95,z:-83}}]]){
  await p.evaluate((i)=>{const s=window.__seki,ids=[...s.session.sim.world].filter(e=>e.id>=4400000&&e.id<5000000).map(e=>e.id);const b=s.session.sim.bus??s.session.bus??s.session.sim.ctx?.bus;b.emit("ScanFocusChanged",{targetId:ids[i],kind:"person"});b.flush?.()},i);
  await zap(n,{...kk,klatki:8}); console.log(n,JSON.stringify(await stan()));
 }
 await g.stop();
}
