import { CROUCH_LEGS } from "/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips/crouch-legs.generated.ts";
for (const [n,c] of Object.entries(CROUCH_LEGS)) {
  const F=c.frames, L=86;
  console.log("==",n,"stride",c.stride);
  for (const s of [0,1]) {
    const row=[];
    for(let f=0;f<F;f++){ const g=(f+1)%F, o=s*12;
      const a=(f,k,i)=>c.legs[f*24+o+k+i];
      const ay=(a(f,6,1)+c.bob[f])*L, ty=(a(f,9,1)+c.bob[f])*L;
      const flat=Math.hypot(a(f,9,0)-a(f,6,0),a(f,9,2)-a(f,6,2))*L;
      const pitch=Math.atan2(ty-ay,flat)*57.3;
      const v=(k)=>Math.hypot(a(g,k,0)-a(f,k,0)+c.stride.x/F,a(g,k,2)-a(f,k,2)+c.stride.z/F)*L/2;
      row.push([f,ay.toFixed(1),ty.toFixed(1),pitch.toFixed(0),v(6).toFixed(1),v(9).toFixed(1)].join(" "));
    }
    console.log("LR"[s],row.join(" | "));
  }
}
