import { src, frame, FF, M } from "../projekt-pomiar/swiat.ts";
const { groundGlass } = await import(M+"door-slots.ts") as any; const { doorwaysOn } = await import(M+"facade-plan.ts") as any; const { venueBoards } = await import(M+"venue-plan.ts") as any;
const { WORLD_STREET_PROPS } = await import("/home/user/SpinalTap/packages/sim/src/content/street-props.ts") as any;
const all=Object.keys(WORLD_STREET_PROPS).flatMap((k)=>[...WORLD_STREET_PROPS[k]]).filter((p:any)=>p.prop==="door");
const T:any={w67499295:[8.5],w67499280:[19.0],w67499283:[12.4],w67499274:[7.3],w67499276:[7.6],w67499277:[9.3],w67499278:[10.7],w67498732:[7.2,9.8],w67504364:[16.2],w66330642:[11.4,11.5],w66330644:[21.3],w66330638:[8.8],w67498760:[18.0],r1156579:[12.3]};
const by=new Map([...src].filter(([,b])=>b).map(([i,b])=>[b.id,i])); let tri=0;
for(const [id,Ls] of Object.entries(T) as any){ const f=frame(by.get(id)!); for(const w of f.walls){ if(w.blind||!Ls.some((l:number)=>Math.abs(l-w.length)<.06)) continue;
 const dx=(w.b.x-w.a.x)/w.length,dz=(w.b.z-w.a.z)/w.length; const d=all.flatMap((p:any)=>{const u=(p.x-w.a.x)*dx+(p.z-w.a.z)*dz,o=(p.x-w.a.x)*w.nx+(p.z-w.a.z)*w.nz;return u>0&&u<w.length&&Math.abs(o)<.5?[[u.toFixed(1),JSON.stringify({shape:p.shape,scale:p.scale,y:+(p.y-f.b.base).toFixed(2)})].join(" ")]:[];});
 const g=groundGlass(f,w); const gt=(d.length||doorwaysOn(w,f.b.doorways??[]).length)*66+g.filter((x:any)=>!x.gate).length*32+30; tri+=gt;
 console.log(id,w.length.toFixed(1),"drzwi-mebel:",d.join(" | ")||"-","drzwi gry:",doorwaysOn(w,f.b.doorways??[]).map((o:any)=>o.u0.toFixed(1)+"-"+o.u1.toFixed(1)).join(" ")||"-","szyby parteru:",g.map((x:any)=>`${x.u0.toFixed(1)}-${Math.min(x.u1,w.length).toFixed(1)}${x.gate?"(brama)":""}`).join(" "),"gora",(FF.metaStorey(FF.frameWallMeta(f,w)[0])*1.25-.85).toFixed(2),"tablice y0",venueBoards(f).filter((v:any)=>v.wall===w).map((v:any)=>(v.y-v.height/2-f.b.base).toFixed(2)).join(" "),"tr",gt); } }
console.log("parter razem tr.",tri);
