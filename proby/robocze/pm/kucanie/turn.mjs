import {readFileSync} from "node:fs";
const R="/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips/";
const C=Object.fromEntries([...readFileSync(R+"crouch-legs.generated.ts","utf8").matchAll(/^ {2}(\w+): (\{.*\}),$/gm)].map(m=>[m[1],JSON.parse(m[2])]));
for(const n of ["crouchTurnLeft","crouchTurnRight"]){const c=C[n];console.log(n,"bob+rel: L knee x,y,z | L ank | L toe | R knee | R ank | R toe   (y nad ziemią)");
 const Y=f=>c.bob[f]; let g=9;for(let f=0;f<c.frames;f++)for(const j of [3,7])g=Math.min(g,c.legs[f*24+j*3+1]+Y(f));
 for(let f=0;f<c.frames;f+=2){const q=j=>[0,1,2].map(a=>(c.legs[f*24+j*3+a]+(a==1?Y(f)-g:0)).toFixed(2).padStart(5)).join(" ");console.log(String(f).padStart(2),"hip",(Y(f)-g).toFixed(2),[1,2,3,5,6,7].map(q).join(" | "))}}
