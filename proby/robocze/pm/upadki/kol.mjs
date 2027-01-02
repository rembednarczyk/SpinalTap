const W='/home/user/SpinalTap/.claude/worktrees/upadki/packages/engine/src/renderer/clips/';
const {DEATH_CLIPS:D}=await import(W+'death-clips.generated.ts');
const F=v=>v.toFixed(2).padStart(6);
for(const n of process.argv.slice(2)){const c=D[n];console.log(n,Object.keys(c).join());for(let f=0;f<c.frames;f++){const h=[0,1,2].map(i=>c.hips[f*3+i]);const j=(k,i)=>h[i]+c.legs[f*24+k*3+i];
console.log(F(f/c.frames*c.cycle),'biodra',F(.92+.86*h[1]),' L kol',F(.92+.86*j(1,1)),F(.86*j(1,2)),'kos',F(.92+.86*j(2,1)),'pal',F(.92+.86*j(3,1)),F(.86*j(3,2)),' P kol',F(.92+.86*j(5,1)),F(.86*j(5,2)),'kos',F(.92+.86*j(6,1)),'pal',F(.92+.86*j(7,1)),F(.86*j(7,2)))}}
