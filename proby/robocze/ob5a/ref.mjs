import { createRequire } from "node:module"; import {readFileSync,writeFileSync} from "node:fs"; import {pathToFileURL} from "node:url";
const r=createRequire("/home/user/SpinalTap/.claude/worktrees/kucanie/tools/animations/src/import.ts");
const THREE=await import(import.meta.resolve? pathToFileURL("/home/user/SpinalTap/.claude/worktrees/kucanie/tools/animations/node_modules/three/build/three.module.js").href:"");
const {FBXLoader}=await import(pathToFileURL("/home/user/SpinalTap/.claude/worktrees/kucanie/tools/animations/node_modules/three/examples/jsm/loaders/FBXLoader.js").href);
const B=["Hips","LeftUpLeg","LeftLeg","LeftFoot","LeftToeBase","RightUpLeg","RightLeg","RightFoot","RightToeBase","Neck","Head"];
const out={};
for(const n of ["walk crouching forward","walk crouching forward left","walk crouching forward right","walk crouching left","walk crouching right","walk crouching backward","walk crouching backward left","walk crouching backward right","crouching turn 90 left","crouching turn 90 right","idle crouching"]){
 const b=readFileSync("/root/mixamo/Pro Rifle Pack/"+n+".fbx"); const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"");
 const c=g.animations[0]; const m=new THREE.AnimationMixer(g); m.clipAction(c).play(); const no={}; g.traverse(o=>{for(const k of B) if(o.name==="mixamorig"+k) no[k]=o});
 const rows=[]; const v=new THREE.Vector3(); const N=Math.round(c.duration*60);
 for(let i=0;i<=N;i++){m.setTime(Math.min(i/60,c.duration-1e-4));g.updateMatrixWorld(true);rows.push(B.flatMap(k=>{no[k].getWorldPosition(v);return [-v.x/100,v.y/100,v.z/100]}));}
 out[n]={dur:c.duration,rows}; const a=rows[0],z=rows[N]; console.log(n,c.duration.toFixed(2),"hips",a.slice(0,3).map(x=>x.toFixed(2)),z.slice(0,3).map(x=>x.toFixed(2)),"knees y",a[7].toFixed(2),a[19].toFixed(2));
}
writeFileSync("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ob5a/ref.json",JSON.stringify(out));
