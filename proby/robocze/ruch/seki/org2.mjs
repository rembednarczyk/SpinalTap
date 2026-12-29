// X Bot na klipie: wysokości i ustawienie stawów (cm, noga 82 cm) co 1/60 s.
import { readFileSync, writeFileSync } from "node:fs";
const T="/home/user/SpinalTap/.claude/worktrees/ruch/tools/animations/";
const THREE=await import(T+"node_modules/three/build/three.module.js");
const {FBXLoader}=await import(T+"node_modules/three/examples/jsm/loaders/FBXLoader.js");
const man=JSON.parse(readFileSync(T+"manifest.json")).body; const out={};
for(const c of ["gettingUp","standUp","dodgeRoll","runUpper","walkUpper"]){const src=man[c];const b=readFileSync("/root/mixamo/"+src.file);const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
const at=n=>g.getObjectByName("mixamorig"+n).getWorldPosition(new THREE.Vector3());g.updateMatrixWorld(true);
const leg=at("LeftUpLeg").distanceTo(at("LeftLeg"))+at("LeftLeg").distanceTo(at("LeftFoot"));const k=82/leg;
const m=new THREE.AnimationMixer(g);m.clipAction(g.animations[0]).play();const f0=src.window?.[0]??0;const end=(src.window?.[1]??g.animations[0].duration)-f0;const rows=[];
for(let t=0;t<=end;t+=1/60){m.setTime(f0+t);g.updateMatrixWorld(true);const r={t};for(const n of ["Hips","Head","Neck","LeftArm","RightArm","LeftForeArm","RightForeArm","LeftHand","RightHand","LeftFoot","RightFoot","LeftToeBase","RightToeBase","LeftLeg","RightLeg"]){const v=at(n);r[n]=[-v.x*k,v.y*k,v.z*k];}
const bend=(a,b,c)=>{const u=at(b).sub(at(a)).normalize(),w=at(c).sub(at(b)).normalize();return Math.acos(Math.max(-1,Math.min(1,u.dot(w))))*57.3};r.elbow=["Left","Right"].map(s=>bend(s+"Arm",s+"ForeArm",s+"Hand"));r.wrist=["Left","Right"].map(s=>bend(s+"ForeArm",s+"Hand",s+"HandMiddle1"));rows.push(r)}
out[c]=rows;console.log(c,end,rows.length)}
writeFileSync("/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/org2.json",JSON.stringify(out));
