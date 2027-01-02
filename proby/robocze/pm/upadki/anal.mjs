const W='/home/user/SpinalTap/.claude/worktrees/upadki/packages/engine/src/renderer/clips/';
const {DEATH_CLIPS:D}=await import(W+'death-clips.generated.ts');const {BODY_CLIPS:B}=await import(W+'body-clips.generated.ts');
const rot=(q,v)=>{const [x,y,z,w]=q,[a,b,c]=v;const tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return[a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]};
for(const n of process.argv.slice(2)){const c=D[n]??B[n];console.log(n,c.cycle,c.frames);
for(let f=0;f<c.frames;f+=c.frames>35?2:1){const h=[0,1,2].map(i=>c.hips[f*3+i]);const q=c.chest.slice(f*4,f*4+4);const fw=rot(q,[0,0,1]),up=rot(q,[0,1,0]);
const j=(k,i)=>h[i]+c.legs[f*24+k*3+i];const F=v=>v.toFixed(2).padStart(6);
console.log(F(f/c.frames*c.cycle),'hips',h.map(F).join(''),' fwd',fw.map(F).join(''),' up',up.map(F).join(''),' aL',[0,1,2].map(i=>F(j(2,i))).join(''),F(j(3,1)),' aR',[0,1,2].map(i=>F(j(6,i))).join(''),F(j(7,1)));}}
