import { src, frame, E, M, FF, isLm, en } from "./swiat.ts";
const { stackTiers } = await import(M+"vertical-plan.ts") as any;
const c:any={}; for(const [i,b] of src){const f=frame(i); if(!(f.b.rise>0)) continue; const t=stackTiers(f); if(isLm(f)){c.lm=(c.lm??0)+1;} else if(!t.length){const k=f.box.halfShort<2?"wąski":(f.b.landmarks?"zabytek obok":"nie mieści"); c[k]=(c[k]??0)+1;}
 if(b?.id==="w67498760") console.log("lm of 67498760",JSON.stringify(f.b.landmarks)); if("w67499280 w67499277 w67499278 w66330644".includes(b?.id??"x")) console.log(b.id,"isLm",isLm(f)); }
console.log(c);
