import {readFileSync} from "node:fs";
const R="/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips/";
const C=Object.fromEntries([...readFileSync(R+"crouch-legs.generated.ts","utf8").matchAll(/^ {2}(\w+): (\{.*\}),$/gm)].map(m=>[m[1],JSON.parse(m[2])]));
const {planted}=await import(R+"planted.ts");
for(const [n,a] of [["crouchToLeft",2],["crouchToRight",6]]){const c=C[n],p=planted(c);console.log(n,c.frames,c.stride);
 const g=(q,f,j,a)=>q.legs[(f%c.frames)*24+j*3+a]+(a==1?c.bob[f%c.frames]:0);
 const mn=j=>Math.min(...Array.from({length:c.frames},(_,f)=>g(c,f,j,1)));
 for(let f=0;f<c.frames;f++)console.log(String(f).padStart(2),"wys k",(86*(g(c,f,a,1)-mn(a))).toFixed(1).padStart(5),"p",(86*(g(c,f,a+1,1)-mn(a+1))).toFixed(1).padStart(5),...[c,p].map(q=>" | v kostka "+[0,2].map(x=>(86*(g(q,f+1,a,x)-g(q,f,a,x)+(x?c.stride.z:c.stride.x)/c.frames)).toFixed(1).padStart(5)).join(" ")+" palce "+[0,2].map(x=>(86*(g(q,f+1,a+1,x)-g(q,f,a+1,x)+(x?c.stride.z:c.stride.x)/c.frames)).toFixed(1).padStart(5)).join(" ")))}
