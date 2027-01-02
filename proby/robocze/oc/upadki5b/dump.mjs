import { createRequire } from "node:module"; import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const B="/home/user/SpinalTap/.claude/worktrees/upadki/tools/animations/node_modules/three/";
const THREE=await import(pathToFileURL(B+"build/three.module.js")); const {FBXLoader}=await import(pathToFileURL(B+"examples/jsm/loaders/FBXLoader.js"));
const J=["Hips","Spine1","Neck","Head","HeadTop_End","LeftUpLeg","LeftLeg","LeftFoot","LeftToeBase","RightUpLeg","RightLeg","RightFoot","RightToeBase","LeftArm","LeftForeArm","LeftHand","RightArm","RightForeArm","RightHand"];
const out={};
for(const f of process.argv.slice(3)){const b=readFileSync(f);const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");const c=g.animations[0];const m=new THREE.AnimationMixer(g);m.clipAction(c).play();const N={};g.traverse(o=>{for(const j of J)if(o.name==="mixamorig"+j)N[j]=o});
const fr=[];for(let t=0;t<=c.duration+1e-6;t+=1/30){m.setTime(Math.min(t,c.duration-1e-4));g.updateMatrixWorld(true);fr.push(J.map(j=>{if(!N[j])return null;const v=new THREE.Vector3().setFromMatrixPosition(N[j].matrixWorld);return[v.x/100,v.y/100,v.z/100]}))}
out[f.split("/").pop()]={J,fr,dur:c.duration};console.log(f.split("/").pop(),c.duration,fr.length)}
writeFileSync(process.argv[2],JSON.stringify(out));
