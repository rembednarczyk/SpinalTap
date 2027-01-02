const W='/home/user/SpinalTap/.claude/worktrees/upadki/packages/engine/src/renderer/clips/';
const {DEATH_CLIPS:D}=await import(W+'death-clips.generated.ts');
const F=v=>v.toFixed(2).padStart(6);
const rot=(q,v)=>{const [x,y,z,w]=q;const [a,b,c]=v;const tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]};
const [n,e='9']=process.argv.slice(2);const c=D[n];const Z=c.hips[2];
for(let f=0;f<c.frames&&f/c.frames*c.cycle<+e;f++){const h=[0,1,2].map(i=>c.hips[f*3+i]);const j=(k,i)=>h[i]+c.legs[f*24+k*3+i];
const q=c.chest.slice(f*4,f*4+4);const u=rot(q,[0,1,0]),fw=rot(q,[0,0,1]);
console.log(F(f/c.frames*c.cycle),'bio y',F(.92+.86*h[1]),'x',F(.86*h[0]),'z',F(.86*(h[2]-Z)),'up',u.map(F).join(''),'przod',fw.map(F).join(''),'| L kol z',F(.86*(j(1,2)-Z)),'kos',F(.86*j(2,0)),F(.92+.86*j(2,1)),F(.86*(j(2,2)-Z)),'| P kol z',F(.86*(j(5,2)-Z)),'kos',F(.86*j(6,0)),F(.92+.86*j(6,1)),F(.86*(j(6,2)-Z)))}
