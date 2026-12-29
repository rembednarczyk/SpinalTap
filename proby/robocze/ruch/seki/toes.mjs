import { readFileSync } from "node:fs";
const T="/home/user/SpinalTap/.claude/worktrees/ruch/tools/animations/";
const THREE=await import(T+"node_modules/three/build/three.module.js");
const {FBXLoader}=await import(T+"node_modules/three/examples/jsm/loaders/FBXLoader.js");
const man=JSON.parse(readFileSync(T+"manifest.json")).body;
for(const c of ["walkUpper","runUpper","gettingUp","standUp"]){const src=man[c];const b=readFileSync("/root/mixamo/"+src.file);const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
const m=new THREE.AnimationMixer(g);m.clipAction(g.animations[0]).play();const f0=src.window?.[0]??0,end=(src.window?.[1]??g.animations[0].duration)-f0;
for(const fps of [30,60])for(const bone of ["LeftToeBase","RightToeBase","LeftFoot","RightFoot"]){let last=null,most=0,at=0;for(let t=0;t<=end+1e-6;t+=1/240){m.setTime(f0+Math.min(t,end-1e-4));g.updateMatrixWorld(true);const q=g.getObjectByName("mixamorig"+bone).getWorldQuaternion(new THREE.Quaternion());(last??=[]).push(q);const p=last[last.length-1-240/fps];if(p){const a=p.angleTo(q)*57.3;if(a>most){most=a;at=t}}}
console.log(c,fps,bone,most.toFixed(1),at.toFixed(2),"koniec",end.toFixed(2))}}
