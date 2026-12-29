import { readFileSync } from "node:fs"; 
const T="/home/user/SpinalTap/.claude/worktrees/ruch/tools/animations/";
const THREE=await import(T+"node_modules/three/build/three.module.js");
const {FBXLoader}=await import(T+"node_modules/three/examples/jsm/loaders/FBXLoader.js");
const man=JSON.parse(readFileSync(T+"manifest.json")).body;
const c=process.argv[2],from=+process.argv[3],to=+process.argv[4],st=+process.argv[5]; { const src=man[c]; const b=readFileSync("/root/mixamo/"+src.file); const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
 const at=n=>g.getObjectByName("mixamorig"+n).getWorldPosition(new THREE.Vector3()); g.updateMatrixWorld(true);
 const leg=at("LeftUpLeg").distanceTo(at("LeftLeg"))+at("LeftLeg").distanceTo(at("LeftFoot")); const arm=at("LeftArm").distanceTo(at("LeftForeArm"))+at("LeftForeArm").distanceTo(at("LeftHand")); const back=at("Hips").distanceTo(at("Neck"));
 console.log(c,"arm/leg",(arm/leg).toFixed(3),"back/leg",(back/leg).toFixed(3));
 const m=new THREE.AnimationMixer(g); m.clipAction(g.animations[0]).play(); const f0=src.window?.[0]??0; const k=82/leg;
 for(let t=from;t<=to;t+=st){m.setTime(f0+t);g.updateMatrixWorld(true); const y=n=>(at(n).y*k).toFixed(0).padStart(3); const p=n=>{const v=at(n).sub(at("Hips"));return "("+(v.x*k).toFixed(0)+","+(v.z*k).toFixed(0)+")"};
 const w=n=>{const v=at(n);return "("+(v.x*k).toFixed(0)+","+(v.y*k).toFixed(0)+","+(v.z*k).toFixed(0)+")"}; const d=(a,b)=>{const v=at(b).sub(at(a));return (Math.atan2(-v.x,v.z)*57.3).toFixed(0)+"/"+(v.y/v.length()).toFixed(2)}; console.log(t.toFixed(2),"hips",w("Hips"),"L",w("LeftHand"),"R",w("RightHand"),"tips",w("LeftHandMiddle4"),w("RightHandMiddle4"),"yaw hand>knuckle",d("LeftHand","LeftHandMiddle1"),d("RightHand","RightHandMiddle1"),"knuckle>tip",d("LeftHandMiddle1","LeftHandMiddle4"),d("RightHandMiddle1","RightHandMiddle4"),"fore",d("LeftForeArm","LeftHand"),d("RightForeArm","RightHand"));}}
