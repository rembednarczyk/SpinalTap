import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const base="/home/user/SpinalTap/.claude/worktrees/narzedzie/tools/animations/node_modules/three/";
const THREE=await import(pathToFileURL(base+"build/three.module.js")); const {FBXLoader}=await import(pathToFileURL(base+"examples/jsm/loaders/FBXLoader.js"));
const D="/root/mixamo/"; const deg=v=>v*180/Math.PI;
for (const f of ["Female Locomotion Pack/walking.fbx","Female Locomotion Pack/standard run.fbx","Female Locomotion Pack/running.fbx","Action Adventure Pack/walking.fbx","Action Adventure Pack/running.fbx"]) {
  if(!existsSync(D+f)){console.log("brak",f);continue}
  const b=readFileSync(D+f); const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),""); const c=g.animations[0];
  const n={}; g.traverse(o=>{n[o.name.replace("mixamorig","")]??=o}); g.updateMatrixWorld(true);
  const P=k=>n[k].getWorldPosition(new THREE.Vector3());
  const m=new THREE.AnimationMixer(g); m.clipAction(c).play(); const N=30; const r={lean:[],pelvis:[],chest:[],twist:[],roll:[],elbow:[],aside:[]};
  for(let i=0;i<N;i++){ m.setTime(c.duration*i/N); g.updateMatrixWorld(true);
    const up=P("Neck").sub(P("Hips")); r.lean.push(deg(Math.atan2(up.z,up.y))); r.roll.push(deg(Math.atan2(up.x,up.y)));
    const yaw=(l,rr)=>{const v=P(l).sub(P(rr));return deg(Math.atan2(-v.z,v.x))}; const p=yaw("LeftUpLeg","RightUpLeg"),h=yaw("LeftArm","RightArm"); r.pelvis.push(p); r.chest.push(h); r.twist.push(h-p);
    const a=P("LeftArm"),e=P("LeftForeArm"),w=P("LeftHand"); r.elbow.push(180-deg(e.clone().sub(a).negate().angleTo(w.clone().sub(e))));
  }
  console.log(f,c.duration.toFixed(2)+"s",Object.entries(r).filter(([,v])=>v.length).map(([k,v])=>`${k} ${Math.min(...v).toFixed(0)}..${Math.max(...v).toFixed(0)}`).join("  "));
}
