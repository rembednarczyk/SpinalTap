import { src, frame, FF, M } from "../projekt-pomiar/swiat.ts";
const { shaderGlass } = await import("/home/user/SpinalTap/packages/engine/test/facade-glass-mask.ts") as any;
const { stackTiers } = await import(M+"vertical-plan.ts") as any; const { doorwaysOn } = await import(M+"facade-plan.ts") as any;
const ids="w67499295 w67499280 w67499283 w67499274 w67499276 w67499277 w67499278 w67498732 w67504364 w66330642 w66330644 w66330638 w67498760 r1156579".split(" ");
const by=new Map([...src].filter(([,b])=>b).map(([i,b])=>[b.id,i]));
const KR=[[240,-66.5],[303.5,-83.8],[329,-85.8],[341.9,-88.7],[365.7,-94.2],[405,-97.7]];
const kr=(w:any)=>{const mx=(w.a.x+w.b.x)/2,mz=(w.a.z+w.b.z)/2;let D=1e9,ok=false;for(let i=0;i+1<KR.length;i++){const [x0,z0]=KR[i] as any,[x1,z1]=KR[i+1] as any;const dx=x1-x0,dz=z1-z0,t=Math.max(0,Math.min(1,((mx-x0)*dx+(mz-z0)*dz)/(dx*dx+dz*dz)));const px=x0+dx*t-mx,pz=z0+dz*t-mz,d=Math.hypot(px,pz);if(d<D){D=d;ok=d<16&&px*w.nx+pz*w.nz>.5*d;}}return ok?D:0;};
let n=0,zle=0;
for(const id of ids){ const f=frame(by.get(id)!); const base=f.b.base; const T=stackTiers(f);
 for(const w of f.walls){ if(w.blind) continue; const D=kr(w); if(!D||w.length<1.4) continue; const m=FF.frameWallMeta(f,w), st=FF.metaStorey(m[0]), bay=Math.floor((m[0]%1)*1000+.5)/100, g=st*1.25;
  const rows=Math.floor((f.eave-base-g)/st), cols=Math.round(w.length/bay); let bad=0,k=0,raw=0; const e=.004;
  for(let r=1;r<=rows;r++) for(let c=0;c<cols;c++){ const u0=(c+.3)*bay,u1=(c+.7)*bay,y0=g+(r-1+.24)*st,y1=g+(r-1+.8)*st; k++;
   const in_=[[u0+e,y0+e],[u1-e,y0+e],[u0+e,y1-e],[u1-e,y1-e]].every(([x,y]:any)=>shaderGlass({x,y},m)==="pane"); const out=[[u0-e,(y0+y1)/2],[u1+e,(y0+y1)/2],[(u0+u1)/2,y0-e],[(u0+u1)/2,y1+e]].every(([x,y]:any)=>shaderGlass({x,y},m)===null); if(!in_||!out) bad++;
   raw=Math.max(raw,Math.abs(y1-(f.ground+(r-1+.8)*f.storey)),Math.abs(u1-(c+.7)*w.bay)); }
  n+=k; zle+=bad;
  const dx=(w.b.x-w.a.x)/w.length,dz=(w.b.z-w.a.z)/w.length;
  const back=T.length?Math.min(...T[0].ring.map((p:any)=>-((p.x-w.a.x)*w.nx+(p.z-w.a.z)*w.nz))):null;
  console.log(id,"sciana",w.length.toFixed(1),"os-ulicy",D.toFixed(1),"okien",k,"zle",bad,"surowe odchylenie",raw.toFixed(2),"parter",g.toFixed(2),"okap",(f.eave-base).toFixed(1),"clutter",(f.b.clutter??0).toFixed(2),"drzwi",doorwaysOn(w,f.b.doorways??[]).map((d:any)=>d.u0.toFixed(1)+"-"+d.u1.toFixed(1)).join(" "),"nadb. cofnieta",back?.toFixed(1),"wys",T.length?(T[T.length-1].y1-f.top).toFixed(0):0, "neon",f.style.neonTrim??"-", "kordon",f.style.stringCourse);
 } }
console.log("razem",n,"zle",zle);
