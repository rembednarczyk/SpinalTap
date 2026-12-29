import { readFileSync } from "node:fs"; 
const T="/home/user/SpinalTap/.claude/worktrees/ruch/tools/animations/";
const THREE=await import(T+"node_modules/three/build/three.module.js");
const {FBXLoader}=await import(T+"node_modules/three/examples/jsm/loaders/FBXLoader.js");
const man=JSON.parse(readFileSync(T+"manifest.json")).body;
for (const c of process.argv.slice(2)) { const src=man[c]; const b=readFileSync("/root/mixamo/"+src.file); const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
 const at=n=>g.getObjectByName("mixamorig"+n).getWorldPosition(new THREE.Vector3()); g.updateMatrixWorld(true);
 const leg=at("LeftUpLeg").distanceTo(at("LeftLeg"))+at("LeftLeg").distanceTo(at("LeftFoot"));
 const h0=at("Hips").y, a0=at("LeftFoot").y; const m=new THREE.AnimationMixer(g); const clip=g.animations[0]; m.clipAction(clip).play(); const [f,t]=src.window??[0,clip.duration];
 const out=[]; for(let i=0;i<Math.round((t-f)*30);i++){m.setTime(f+i/30);g.updateMatrixWorld(true);const k=["Left","Right"].map(s=>{const a=at(s+"UpLeg"),b=at(s+"Leg"),c=at(s+"Foot");return Math.round(180/Math.PI*b.clone().sub(a).angleTo(c.clone().sub(b)))}); out.push((at("Hips").y/leg*82).toFixed(1)+"("+k.join()+")");} console.log(c,"leg",leg.toFixed(1),"hips0",(h0/leg*82).toFixed(1),"ankle0",(a0/leg*82).toFixed(1),out.join(" ")); }
