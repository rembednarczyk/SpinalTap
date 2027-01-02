import {readFileSync} from "node:fs";
const R="/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips/";
const load=f=>Object.fromEntries([...readFileSync(R+f,"utf8").matchAll(/^ {2}(\w+): (\{.*\}),$/gm)].map(m=>[m[1],JSON.parse(m[2])]));
const C={...load("crouch-legs.generated.ts")};const L=load("leg-clips.generated.ts");for(const k of ["walk","crouch","crouchRight","crouchLeft","crouchBackRight","crouchBackLeft"])C["old:"+k]=L[k];
for(const [n,c] of Object.entries(C)){
 const p=(f,j,a)=>c.legs[((f+c.frames)%c.frames)*24+j*3+a]+(a==1?c.bob[(f+c.frames)%c.frames]:0);
 let ys=[];for(let f=0;f<c.frames;f++)ys.push(p(f,2,1),p(f,6,1));const g=Math.min(...ys);
 const row=j=>{let s="";const first=Infinity;for(let f=0;f<c.frames;f++){
  const d=[0,2].map(a=>{const w=(f==c.frames-1)?0:0;return p(f+1,j,a)-p(f-1,j,a)});
  const v=Math.hypot(d[0]+2*c.stride.x/c.frames,d[1]+2*c.stride.z/c.frames)*c.frames/2/c.cycle*.86; // m/s foot over ground
  s+=v<0.35?"#":v<0.8?"+":"."}return s};
 const hy=[];for(let f=0;f<c.frames;f++)hy.push(-Math.min(p(f,2,1),p(f,6,1)));
 console.log(n.padEnd(20),"ankL",row(2)," toeL",row(3));console.log(" ".repeat(20),"ankR",row(6)," toeR",row(7),"ank low",(Math.max(...hy)).toFixed(2),"hip-ank mean",(ys.reduce((a,b)=>a+b)/ys.length).toFixed(2), "bob",Math.min(...c.bob),Math.max(...c.bob));
 const w=[0,1,2].map(a=>[2,6].map(j=>{let m=0;for(let f=0;f<c.frames;f++)m+=p(f,j,a);return (m/c.frames).toFixed(2)}).join("/"));console.log(" ".repeat(20),"mean ankle x",w[0],"z",w[2]);
}
