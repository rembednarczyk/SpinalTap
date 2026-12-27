import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const base="/home/user/SpinalTap/.claude/worktrees/narzedzie/tools/animations/node_modules/three/";
const THREE=await import(pathToFileURL(base+"build/three.module.js")); const {FBXLoader}=await import(pathToFileURL(base+"examples/jsm/loaders/FBXLoader.js"));
const J=["Head","HeadTop_End","Neck","Spine1","Hips","LeftArm","LeftForeArm","LeftHand","LeftHandMiddle1","RightArm","RightForeArm","RightHand","RightHandMiddle1","LeftUpLeg","LeftLeg","LeftFoot","LeftToeBase","RightUpLeg","RightLeg","RightFoot","RightToeBase"];
const out={};
for(const [k,f] of Object.entries({chodK:"Female Locomotion Pack/walking.fbx",biegK:"Female Locomotion Pack/running.fbx",chodM:"Action Adventure Pack/walking.fbx",biegM:"Action Adventure Pack/running.fbx"})){
 const b=readFileSync("/root/mixamo/"+f); const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),""); const c=g.animations[0]; const n={}; g.traverse(o=>{n[o.name.replace("mixamorig","")]??=o});
 const m=new THREE.AnimationMixer(g); m.clipAction(c).play(); const fr=[];
 for(let i=0;i<24;i++){m.setTime(c.duration*i/24);g.updateMatrixWorld(true);const h=n.Hips.getWorldPosition(new THREE.Vector3());fr.push(Object.fromEntries(J.filter(j=>n[j]).map(j=>{const p=n[j].getWorldPosition(new THREE.Vector3());return[j,[p.x-h.x,p.y,p.z-h.z]]})));}
 out[k]={dur:c.duration,fr};
 const S=Math.abs(fr[0].LeftArm[0]-fr[0].RightArm[0]); 
 for(const s of ["Left","Right"]){const w=fr.map(q=>q[s+"Hand"]),sg=s=="Left"?1:-1; const mm=a=>Math.min(...a).toFixed(0)+".."+Math.max(...a).toFixed(0);
  let fwd=w.reduce((a,b)=>b[2]>a[2]?b:a), bk=w.reduce((a,b)=>b[2]<a[2]?b:a);
  console.log(k,c.duration.toFixed(2),s,"bok",mm(w.map(p=>p[0]*sg)),"przod",mm(w.map(p=>p[2])),"wys",mm(w.map(p=>p[1])),"w przodzie bok",(fwd[0]*sg).toFixed(0),"wys",fwd[1].toFixed(0),"| w tyle bok",(bk[0]*sg).toFixed(0),"wys",bk[1].toFixed(0),"bark",(fr[0][s+"Arm"][0]*sg).toFixed(0),"biodra wys",fr[0].Hips[1].toFixed(0));}
 }
writeFileSync("stick.json",JSON.stringify(out));
