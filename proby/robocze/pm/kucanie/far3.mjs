import { CROUCH_LEGS } from "/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips/crouch-legs.generated.ts";
for (const [n,c] of Object.entries(CROUCH_LEGS)) for (const s of [0,1]) {
  const r=[];
  for(let f=0;f<c.frames;f++){ const g=(j,i)=>c.legs[f*24+j*3+i];
    const H=[0,4].map(j=>[0,1,2].map(i=>g(j,i))); const m=H[0].map((v,i)=>(v+H[1][i])/2); const ap=Math.hypot(...H[0].map((v,i)=>v-H[1][i]))/2;
    const own=[m[0]+(s?ap:-ap),m[1],m[2]]; const a=[0,1,2].map(i=>g(s*4+2,i));
    const d=(p)=>Math.hypot(...p.map((v,i)=>v-a[i]));
    r.push(d(H[s]).toFixed(2).slice(-3)+"/"+d(own).toFixed(2).slice(-3)+"("+((a[0]-own[0])*86).toFixed(0)+","+((a[2]-own[2])*86).toFixed(0)+")");
  }
  console.log(n,"LR"[s],r.join(" "));
}
