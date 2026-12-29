import { readFileSync } from "node:fs"; import { globSync } from "node:fs";
const T="/home/user/SpinalTap/.claude/worktrees/ruch/tools/animations/";
const {FBXLoader}=await import(T+"node_modules/three/examples/jsm/loaders/FBXLoader.js"); await import(T+"node_modules/three/build/three.module.js");
for (const f of globSync("/root/mixamo/**/*.fbx")) { const b=readFileSync(f); if (b.readUInt32LE(23)<7000) {console.log("stary",f);continue;} try { const g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),""); const n=[]; g.traverse(o=>o.isSkinnedMesh&&n.push(o.name+":"+o.geometry.attributes.position.count)); if(n.length) console.log(f,n.join()); } catch(e){console.log(f,e.message)} }
