import { src, frame, en, M } from "./swiat.ts";
const { findSpans, spanFootbridge, spanBillboard } = await import(M+"canyon-plan.ts") as any; const { shopBlades } = await import(M+"sign-plan.ts") as any; const { venueBoards } = await import(M+"venue-plan.ts") as any;
const { WORLD_STREET_PROPS, GAME_PROPS } = await import("/home/user/SpinalTap/packages/sim/src/content/street-props.ts") as any;
const ids="w67499295 w67499280 w67499283 w67499274 w67499276 w67499277 w67499278 w67498732 w67504364 w66330642 w66330644 w66330638 w67498760 r1156579".split(" ");
const by=new Map([...src].filter(([,b])=>b).map(([i,b])=>[b.id,i])); const all=Object.keys(WORLD_STREET_PROPS).flatMap((k)=>[...WORLD_STREET_PROPS[k]]); console.log("mebli",all.length);
const spans=[...src].filter(([,b])=>b&&Math.abs(b.x-320)<140&&Math.abs(b.z+80)<100).flatMap(([i])=>findSpans(frame(i),en.acrossAt));
const K:any={};
for(const id of ids){ const f=frame(by.get(id)!); const P:any={}; const on=(x:number,z:number,d:number)=>f.walls.find((w:any)=>{const dx=(w.b.x-w.a.x)/w.length,dz=(w.b.z-w.a.z)/w.length;const u=(x-w.a.x)*dx+(z-w.a.z)*dz,o=(x-w.a.x)*w.nx+(z-w.a.z)*w.nz;return !w.blind&&u>-.2&&u<w.length+.2&&o>-.3&&o<d;});
 for(const p of all) if(on(p.x,p.z,.45)) { const k=p.prop==="decal"?"decal":p.prop; P[k]=(P[k]??0)+1; }
 const pl=(f.b.plates??[]).filter((p:any)=>on((p.a.x+p.b.x)/2,(p.a.z+p.b.z)/2,.6)).map((p:any)=>{const w=on((p.a.x+p.b.x)/2,(p.a.z+p.b.z)/2,.6);const dx=(w.b.x-w.a.x)/w.length,dz=(w.b.z-w.a.z)/w.length;const ua=(p.a.x-w.a.x)*dx+(p.a.z-w.a.z)*dz,ub=(p.b.x-w.a.x)*dx+(p.b.z-w.a.z)*dz;return [Math.min(ua,ub).toFixed(1),Math.max(ua,ub).toFixed(1),(p.bottom-f.b.base).toFixed(1),(p.top-f.b.base).toFixed(1),"L"+w.length.toFixed(1)].join("/");});
 let fb=0,bb=0; for(const s of spans) for(const e of [s.a,s.b]) if(on(e.x,e.z,.4)){ if(spanFootbridge(s)) fb++; if(spanBillboard(s)) bb++; }
 console.log(id,JSON.stringify(P),"neony gry u0/u1/y0/y1:",pl.join(" "),"kladki",fb,"billboardy",bb,"ostrza",shopBlades(f).length,"tablice",venueBoards(f).map((v:any)=>[v.u.toFixed(1),v.width.toFixed(1),(v.y-f.b.base).toFixed(1),v.height.toFixed(2),"L"+v.wall.length.toFixed(1)].join("/")).join(" ")); }
console.log([...new Set(all.map((p:any)=>p.prop))].join(" "));
