// Prototyp planu „Elewacje 2077”: przydział rodzin, liczba trójkątów i wierzchołków z MeshSink gry, czas, kolizje.
import { src, frame, isLm, cellOf, en, E, M, FF } from "../projekt-pomiar/swiat.ts";
import { readFileSync, writeFileSync } from "node:fs";
const { MeshSink } = await import(E + "mesh-sink.ts") as any;
const { stackTiers, planNearVertical } = await import(M + "vertical-plan.ts") as any;
const { doorwaysOn, planNearBuilding } = await import(M + "facade-plan.ts") as any;
const { shopBlades } = await import(M + "sign-plan.ts") as any;
const { venueBoards } = await import(M + "venue-plan.ts") as any;
const { bracketSpots } = await import(M + "bracket-plan.ts") as any;
const { planWallClutter } = await import(M + "wall-clutter.ts") as any;
const { findSpans, spanCables, spanFootbridge } = await import(M + "canyon-plan.ts") as any;
const { distanceToBox } = await import(M + "polygon.ts") as any;
const { LUBLIN_CHUNKS } = await import("/home/user/SpinalTap/packages/sim/src/content/lublin/index.ts") as any;
const ROWS=+(process.env.ROWS??9), OWNR=+(process.env.OWNR??9);
const W = { ten:1, mod:2, civ:3, chu:4, ind:5, blk:6 };
const RECT:any = { 1:[.3,.7,.24,.8], 2:[.1,.9,.25,.84], 3:[.28,.72,.2,.86], 5:[.04,.96,.56,.8], 6:[.2,.8,.3,.76] };
const unit = (look:number, salt:number) => { let h=(look^Math.imul(salt,0x9e3779b1))>>>0; h=Math.imul(h^(h>>>16),0x85ebca6b)>>>0; h=Math.imul(h^(h>>>13),0xc2b2ae35)>>>0; return ((h^(h>>>16))>>>0)/4294967296; };
// ulice: odcinki z połową szerokości
const segs:number[][] = []; for (const c of LUBLIN_CHUNKS) for (const s of c.streets) for (let i=0;i+3<s.line.length;i+=2) segs.push([s.line[i],s.line[i+1],s.line[i+2],s.line[i+3],s.half?Math.max(...s.half):4]);
const front = (w:any) => { const mx=(w.a.x+w.b.x)/2, mz=(w.a.z+w.b.z)/2; if (w.length<4) return false;
  for (const [x0,z0,x1,z1,h] of segs as any) { const dx=x1-x0,dz=z1-z0,L=dx*dx+dz*dz||1; const t=Math.max(0,Math.min(1,((mx-x0)*dx+(mz-z0)*dz)/L)); const px=x0+dx*t-mx,pz=z0+dz*t-mz,d=Math.hypot(px,pz); if (d<Math.min(h,8)+11 && (px*w.nx+pz*w.nz)>0.6*d) return true; } return false; };
const F = new Map<number, any>();
for (const [i,b] of src) { const f = frame(i); F.set(i, { i, b, f, cell: cellOf.get(i) }); }
// ---------- przydział ----------
const OWN:any = { w67499295:"porzadek", w67499280:"wykusz", w67499283:"attyka", w67499274:"porzadek", w67499276:"wykusz", w67499277:"attyka", w67499278:"szczyt", w67498732:"balkon", w67504364:"attyka", w66330642:"balkon", w66330644:"szczyt", w66330638:"porzadek", w67498760:"attyka", r1156579:"wykusz" };
if(process.env.NEWOWN) Object.assign(OWN,{ w67499295:"wykusz", w67499280:"balkon", w67504364:"porzadek" });
const KR=[[240,-66.5],[303.5,-83.8],[329,-85.8],[341.9,-88.7],[365.7,-94.2],[405,-97.7]]; const kr=(w:any)=>{const mx=(w.a.x+w.b.x)/2,mz=(w.a.z+w.b.z)/2;let D=1e9,ok=false;for(let i=0;i+1<KR.length;i++){const [x0,z0]=KR[i] as any,[x1,z1]=KR[i+1] as any;const dx=x1-x0,dz=z1-z0,t=Math.max(0,Math.min(1,((mx-x0)*dx+(mz-z0)*dz)/(dx*dx+dz*dz)));const px=x0+dx*t-mx,pz=z0+dz*t-mz,d=Math.hypot(px,pz);if(d<D){D=d;ok=d<16&&px*w.nx+pz*w.nz>.5*d;}}return ok;};
const klass = (o:any):string => { const { f, b } = o, u=f.b.use, w=f.style.window;
  if (isLm(f)) return "przepis"; if (f.b.canopy||f.b.lifted||f.style.freeTower) return "poza";
  if (u==="historic"||b?.heritage||u==="church"||u==="civic") return "zachowana";
  if (!b) return "poza";
  const h=f.top-f.b.base;
  if (u==="industrial"||u==="garage") return "hala";
  if (w===W.blk||w===W.mod||f.b.levels>=6) return "plyta";
  if (h<6.5||f.b.levels<=1) return "dom";
  if (!o.fr.length||!o.st) return "oficyna"; if (b?.district==="kanal"||f.b.bracketSigns) return "stare"; return "kamienica"; };
const nearOf = new Map<number, number[]>();
const L = [...F.values()].filter(o=>o.b);
const mid = (r:any[]) => ({ x:r.reduce((a,p)=>a+p.x,0)/r.length, z:r.reduce((a,p)=>a+p.z,0)/r.length });
for (const o of L) { const ring=o.f.b.ring; const xs=ring.map((p:any)=>p.x), zs=ring.map((p:any)=>p.z); o.bb=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]; }
for (const o of L) nearOf.set(o.i, L.filter(p=>p!==o && p.bb[0]-1.5<o.bb[1]&&p.bb[1]+1.5>o.bb[0]&&p.bb[2]-1.5<o.bb[3]&&p.bb[3]+1.5>o.bb[2]).map(p=>p.i));
const fits = (o:any, fam:string):number => { const f=o.f, fr=o.fr, len=Math.max(0,...fr.map((w:any)=>w.length)), rows=o.rows; const pit=(f.b.roof??0)>0.3&&f.style.roof!=="flat"&&!(f.b.rise>0&&stackTiers(f).length);
  switch(fam){ case"attyka":return f.style.attic!=="none"&&!pit?1.05:0; case"porzadek":return rows>=2&&len>=7?1:0; case"balkon":return rows>=1&&len>=5?1.1:0; case"wykusz":return rows>=2&&len>=6?1.15:0; case"szczyt":return len>=7?1.0:0;
    case"siec":return rows>=2?1:0.2; case"ganek":return rows>=1?1:0.3; default:return 1; } };
const POOL:any = { kamienica:["attyka","porzadek","balkon","wykusz","szczyt"], stare:process.env.STARE4?["siec","ganek","szczyt","porzadek"]:["siec","ganek"], plyta:["plyta"], dom:["dom"], hala:["hala"] };
for (const o of L) { const f=o.f; o.vis=f.walls.filter((w:any)=>!w.blind&&!FF.hiddenWall(f,w)); o.fr=o.vis.filter(front); const w0=o.vis.find((w:any)=>w.bay>0); o.st=w0?FF.metaStorey(FF.frameWallMeta(f,w0)[0]):0; o.rows=o.st?Math.max(0,Math.floor((f.eave-f.b.base-1.25*o.st)/o.st)):0; o.k=klass(o); }
const order=[...L].sort((a,b)=>a.f.b.look-b.f.b.look); let rep=0,adj=0;
for (const o of order) { const pool=POOL[o.k]; if(!pool){o.fam=o.k;continue;} if(OWN[o.b.id]){o.fam=OWN[o.b.id];o.v=0;} }
for (const o of order) { if(o.fam) continue; const pool:string[]=POOL[o.k]; const nb=nearOf.get(o.i)!.map(i=>F.get(i)); let best="",bs=-1; for(const fam of pool){ let s=fits(o,fam)*(0.35+unit(o.f.b.look,11+pool.indexOf(fam))); if(nb.some(n=>n.fam===fam)) s*=0.2; if(s>bs){bs=s;best=fam;} } o.fam=best;
  let bv=0,vs=-1; for(let v=0;v<12;v++){ let s=unit(o.f.b.look,40+v); if(nb.some(n=>n.fam===best&&n.v===v)) s-=2; else if(process.env.RAD&&L.some(n=>n!==o&&n.fam===best&&n.v===v&&Math.hypot((n.bb[0]+n.bb[1]-o.bb[0]-o.bb[1])/2,(n.bb[2]+n.bb[3]-o.bb[2]-o.bb[3])/2)<60)) s-=1.5; else if(nb.some(n=>n.v!==undefined&&n.v%3===v%3)) s-=.5; if(s>vs){vs=s;bv=v;} } o.v=bv; }
// ---------- geometria ----------
const C=[.5,.5,.5,1];
const planOf = (o:any, sink:any, lite:boolean) => { const {f,fam}=o; const res:any[]=[]; let skipped=0; if(!POOL[o.k]||!o.st) { if(!["dom","hala"].includes(fam)) return {res,skipped}; }
  const own=!!OWN[o.b.id], base=f.b.base, st=o.st, g=st*1.25;
  const blades=lite?[]:shopBlades(f), br=bracketSpots(f);
  for (const w of o.vis) { const isF=o.fr.includes(w), ownW=own&&kr(w); if(w.length<1.4) continue; const dx=(w.b.x-w.a.x)/w.length, dz=(w.b.z-w.a.z)/w.length, yaw=Math.atan2(-dz,dx);
    const P=(u:number,y:number,out:number)=>({x:w.a.x+dx*u+w.nx*out,y,z:w.a.z+dz*u+w.nz*out}), N={x:w.nx,y:0,z:w.nz};
    const q=(u0:number,u1:number,y0:number,y1:number,out:number)=>sink.quad([P(u0,y0,out),P(u1,y0,out),P(u1,y1,out),P(u0,y1,out)],N,C);
    // pudło bez pleców (5 ścian albo mniej)
    const bx=(u0:number,u1:number,y0:number,y1:number,o0:number,o1:number,t=true,d=true)=>{ q(u0,u1,y0,y1,o1); sink.quad([P(u0,y0,o0),P(u0,y0,o1),P(u0,y1,o1),P(u0,y1,o0)],{x:-dx,y:0,z:-dz},C); sink.quad([P(u1,y0,o0),P(u1,y0,o1),P(u1,y1,o1),P(u1,y1,o0)],{x:dx,y:0,z:dz},C); if(t) sink.quad([P(u0,y1,o0),P(u1,y1,o0),P(u1,y1,o1),P(u0,y1,o1)],{x:0,y:1,z:0},C); if(d) sink.quad([P(u0,y0,o0),P(u1,y0,o0),P(u1,y0,o1),P(u0,y0,o1)],{x:0,y:-1,z:0},C); };
    const taken:any[]=[]; const doors=doorwaysOn(w,f.b.doorways??[]);
    for(const b of blades) if(b.wall===w) taken.push([b.u-.4,b.u+.4,b.y-2.3,b.y+2.3]); for(const v of o.vb??=venueBoards(f)) if(v.wall===w) taken.push([v.u-v.width/2-.05,v.u+v.width/2+.05,v.y-v.height/2-.05,v.y+v.height/2+.05]); for(const b of br) if(b.wall===w) taken.push([b.u-.4,b.u+.4,b.y-1.2,b.y+.3]);
    for(const p of f.b.plates??[]){ const ua=(p.a.x-w.a.x)*dx+(p.a.z-w.a.z)*dz, ub=(p.b.x-w.a.x)*dx+(p.b.z-w.a.z)*dz, off=Math.abs((p.a.x-w.a.x)*w.nx+(p.a.z-w.a.z)*w.nz); if(off<.8&&Math.max(ua,ub)>0&&Math.min(ua,ub)<w.length) taken.push([Math.min(ua,ub)-.05,Math.max(ua,ub)+.05,p.bottom-.05,p.top+.05]); }
    for (const c of o.cab??[]) for(let k=0;k<=12;k++){ const t=k/12*.12; for(const tt of [t,1-t]){ const py=c.a.y+(c.b.y-c.a.y)*tt-Math.sin(tt*Math.PI)*c.sag, px=c.a.x+(c.b.x-c.a.x)*tt, pz=c.a.z+(c.b.z-c.a.z)*tt; const u=(px-w.a.x)*dx+(pz-w.a.z)*dz, ou=(px-w.a.x)*w.nx+(pz-w.a.z)*w.nz; if(ou>-.3&&ou<1.3&&u>0&&u<w.length) taken.push([u-.1,u+.1,py-.4,py+.1,1]); } }
    const free=(u0:number,u1:number,y0:number,y1:number,out=1)=>!taken.some(t=>!(t[4]&&out<.3)&&t[0]<u1&&t[1]>u0&&t[2]<y1&&t[3]>y0);
    const add=(name:string,u0:number,u1:number,y0:number,y1:number,out:number,fn:()=>void,must=false)=>{ if(!must&&!free(u0,u1,y0,y1,out)){skipped++;return false;} const a=sink.indices.length; fn(); res.push({name,wall:w,u0,u1,y0,y1,out,t:(sink.indices.length-a)/3}); if(out>.15) taken.push([u0,u1,y0,y1]); return true; };
    const n=w.bay>0?Math.round(w.length/w.bay):0, r=RECT[f.style.window]; const bay=n?Math.floor((FF.frameWallMeta(f,w)[0]%1)*1000+.5)/100:0;
    const upper = ["attyka","porzadek","balkon","wykusz","szczyt","siec","ganek"].includes(fam);
    // zabrane okna: balkony i wykusze najpierw
    const eave=f.eave;
    if (isF&&upper&&n>0) {
      const ks=own?o.fr.filter(kr):[]; const mainW=(ks.length?ks:o.fr).reduce((a:any,b:any)=>b.length>a.length?b:a);
      if (fam==="wykusz"&&w===mainW&&n>=2) { const cs=[1+(o.v%2),0,1,2,3,4].filter(c=>c<n); let done=false; const R0=o.rows; for(const [ra,rb] of [[1,2],[2,3],[2,2],[1,1],[3,3]] as any){ if(done||rb>R0) continue; for(const c of cs){ const u0=c*bay+.12*bay,u1=(c+1)*bay-.12*bay,y0=base+g+(ra-1)*st+.18*st,y1=base+g+rb*st-.02*st; if(add("wykusz",u0,u1,y0-.6,y1+.35,.85,()=>{ bx(u0+.25,u1-.25,y0,y1,0,.85,false,false); bx(u0,u1,y1,y1+.3,0,.95); sink.quad([P(u0+.25,y0-.55,0),P(u1-.25,y0-.55,0),P(u1-.25,y0,.85),P(u0+.25,y0,.85)],{x:0,y:-1,z:0},C); q(u0+.35,u1-.35,y0+.5,y1-.4,.87); for(let k=0;k<4;k++) bx(u0+.3+k*(u1-u0-.6)/4,u0+.36+k*(u1-u0-.6)/4,y0+.4,y1-.3,.85,.95,false,false); })) {done=true; o.wy=[c,ra,rb]; break;} } } }
      if ((fam==="balkon"||(fam==="szczyt"&&o.v%3===0)||(fam==="attyka"&&w===mainW)||fam==="ganek")&&n>=1) {
        const long=fam==="ganek"; const rowsB=long?[o.rows]:fam==="balkon"?(o.v%3===0?[1,2]:o.v%3===1?[1]:[1,2,3]):own?[2,1,3].filter(r=>r<=o.rows):[Math.min(2,o.rows)]; let one=0;
        for(const row of rowsB){ if(row<1||row>o.rows||(own&&fam!=='balkon'&&one)) continue; const cols=long?[[0,n]]:o.v%3===1||fam==="attyka"?[[Math.floor((n-1)/2),Math.min(2,n)]]:Array.from({length:Math.ceil(n/2)},(_,k)=>[2*k+(row%2&&2*k+1<n?0:0),1]);
          for(const [c0,k] of cols as any){ if(c0+k>n) continue; const wide=k*bay-(long?.3:.35*bay), um=(c0+k/2)*bay, u0=um-wide/2,u1=um+wide/2, y=base+g+(row-1)*st+.16*st, dep=long?.75:.85; if(y-base<2.9) continue;
            if(add("balkon",u0,u1,y-.45,y+1.1,dep,()=>{ bx(u0,u1,y-.14,y,0,dep); if(!lite){ const nk=Math.max(2,Math.round(wide/2)); for(let j=0;j<nk;j++){ const uu=u0+.25+j*(wide-.6)/(nk-1); bx(uu,uu+.14,y-.45,y-.14,0,dep*.7,false,true);} bx(u0,u1,y+.95,y+1.02,dep-.06,dep,true,true); const nb=Math.round(wide/(process.env.LEAN&&!ownW?.36:.24)); for(let j=0;j<nb;j++){ const uu=u0+j*wide/nb; q(uu,uu+.07,y,y+.95,dep-.02); } } else q(u0,u1,y+.1,y+1,dep-.02); })) {one++; (o.bk??=[]).push([+u0.toFixed(1),+u1.toFixed(1),row]);} } } }
      if (fam==="porzadek"&&!lite) for(let c=0;c<=n;c++){ const um=Math.min(Math.max(c*bay,.32),w.length-.32); add("pilaster",um-.28,um+.28,base+g+.3,eave-.6,.12,()=>{ bx(um-.24,um+.24,base+g+.3,eave-.6,0,.1,false,false); bx(um-.3,um+.3,eave-.95,eave-.6,0,.16); bx(um-.3,um+.3,base+g+.25,base+g+.55,0,.14); }); }
      // gzyms
      const gd=fam==="porzadek"?.75:fam==="ganek"?.5:.6; if(add("gzyms",0,w.length,eave-.32,eave,gd,()=>{ bx(0,w.length,eave-.3,eave,0,gd); if(!lite&&fam!=="ganek"&&(ownW||!process.env.LEAN)) for(let c=0;c<2*n;c++){ const um=(c+.5)*bay/2; bx(um-.08,um+.08,eave-.62,eave-.3,0,gd*.75,false,true);} },true)){}
      const len=w.length;
      if(fam==="attyka"||fam==="siec"){ const m=Math.max(2,Math.round(len/(fam==="siec"?1.6:1.25))), s=len/m, y=f.top+.1; add("attyka",0,len,f.top,f.top+1,.05,()=>{ for(let k=0;k<m;k++){ const u=k*s+s*.12,v=(k+1)*s-s*.12,h=(k%2?.55:.95); bx(u,v,y,y+h*.6,-.3,0,true,false); if(!lite){ bx(u+s*.16,v-s*.16,y+h*.6,y+h,-.3,0,true,false); q(u+s*.2,v-s*.2,y-.75,y-.15,.02);} } },true); }
      if(fam==="szczyt"&&w===mainW){ const sw=Math.min(6,len*.6), uc=o.v%3===0?len/2:o.v%3===1?sw/2+.3:len-sw/2-.3, y=f.eave; add("szczyt",uc-sw/2,uc+sw/2,y,y+3.2,.1,()=>{ const pts=[[-.5,0],[-.5,.22],[-.38,.3],[-.33,.55],[-.2,.62],[-.13,.9],[0,1],[.13,.9],[.2,.62],[.33,.55],[.38,.3],[.5,.22],[.5,0]]; for(let k=0;k+1<pts.length;k++){ const a=pts[k]!,b=pts[k+1]!; const A=[uc+a[0]!*sw,y+a[1]!*3.2],B=[uc+b[0]!*sw,y+b[1]!*3.2]; if(A[0]!==B[0]) for(const [oo,sg] of [[.1,1],[-.25,-1]] as any) sink.quad([P(A[0],y,oo),P(B[0],y,oo),P(B[0],B[1],oo),P(A[0],A[1],oo)],{x:w.nx*sg,y:0,z:w.nz*sg},C); if(!lite) sink.quad([P(A[0],A[1],-.25),P(B[0],B[1],-.25),P(B[0],B[1],.16),P(A[0],A[1],.16)],{x:0,y:1,z:0},C); } },true); }
      // portal przy drzwiach gry
      if(!lite) for(const d of doors) if(d.bottom<base+.6&&d.top-d.bottom<3.2) add("portal",d.u0-.35,d.u1+.35,d.bottom,d.top+.5,.12,()=>{ bx(d.u0-.32,d.u0-.04,d.bottom,d.top,0,.1,false,false); bx(d.u1+.04,d.u1+.32,d.bottom,d.top,0,.1,false,false); bx(d.u0-.38,d.u1+.38,d.top+.02,d.top+.3,0,.12); });
    }
    if(!lite&&upper&&n>0&&isF) for(let row=1;row<=Math.min(o.rows,ownW?OWNR:ROWS);row++) for(let c=0;c<n;c++){ const u0=(c+r[0])*bay,u1=(c+r[1])*bay,y0=base+g+(row-1+r[2])*st,y1=base+g+(row-1+r[3])*st; if(res.some(e=>e.wall===w&&e.name==="wykusz"&&e.u0<u1&&e.u1>u0&&e.y0<y1&&e.y1>y0)) continue;
      add("opaska",u0-.17,u1+.17,y0,y1+.17,.06,()=>{ bx(u0-.17,u0,y0,y1,0,.06,false,false); bx(u1,u1+.17,y0,y1,0,.06,false,false); bx(u0-.17,u1+.17,y1,y1+.17,0,.06,true,false); });
      add("parapet",u0-.22,u1+.22,y0-.12,y0,.16,()=>bx(u0-.22,u1+.22,y0-.1,y0,0,.16));
      if(row===1) add("naczolek",u0-.25,u1+.25,y1+.2,y1+.45,.2,()=>bx(u0-.25,u1+.25,y1+.22,y1+.34,0,.2)); }
    if(fam==="plyta"&&isF&&n>0){ // loggie co drugie pole, pionowe szyby
      for(let c=0;c<n;c+=2){ for(let row=1;row<=o.rows;row++){ const u0=c*bay+.1,u1=(c+1)*bay-.1,y=base+g+(row-1)*st+.1; if(y-base<2.9) continue; add("loggia",u0,u1,y-.12,y+1,.9,()=>{ bx(u0,u1,y-.12,y+(lite?.95:.02),lite?.02:0,.9,!lite,true); if(!lite){ q(u0,u1,y+.1,y+.98,.88);} }); } }
      if(!lite) add("szyb",w.length-1.1,w.length-.2,base+3,f.top+1.2,.7,()=>bx(w.length-1.1,w.length-.2,base+3,f.top+1.2,0,.7)); }
    if(fam==="dom"&&isF){ add("okap",0,w.length,f.eave-.15,f.eave,.45,()=>{bx(0,w.length,f.eave-.14,f.eave,0,.45); if(!lite) for(let c=0;c<Math.max(1,n);c++) bx((c+.5)*w.length/Math.max(1,n)-.9,(c+.5)*w.length/Math.max(1,n)+.9,f.eave-.75,f.eave-.68,0,.35);},true); }
    if(fam==="hala"&&w.length>5){ const m=Math.round(w.length/4); if(!lite||m<12) for(let c=0;c<=m;c++) add("lizena",c*w.length/m-.15,c*w.length/m+.15,f.b.foot,f.eave,.1,()=>bx(Math.max(0,c*w.length/m-.15),Math.min(w.length,c*w.length/m+.15),f.b.foot,f.eave,0,.1,false,false)); }
  }
  return {res,skipped}; };
// kable na budynek
const allCab:any[]=[]; for(const o of L){ if(isLm(o.f)) continue; for(const s of findSpans(o.f,en.acrossAt)) { for(const c of spanCables(s,false,en.drawnGround)) allCab.push(c); } }
for(const o of L){ const [a,b,c,d]=o.bb; o.cab=allCab.filter(k=>[k.a,k.b].some((p:any)=>p.x>a-1&&p.x<b+1&&p.z>c-1&&p.z<d+1)); }
const { planNearFrames } = await import(M + "cell-plan.ts") as any; const { bakeSlots } = await import(M + "facade-props.ts") as any; const { planNearCanyon } = await import(M + "canyon-plan.ts") as any;
const { parseCityProps, mergeCityProps } = await import(E + "city-props.ts") as any; const glb=(f:string)=>{const b=readFileSync("/home/user/SpinalTap/packages/app/public/city/"+f);return parseCityProps(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}; const props=mergeCityProps(glb("city-props.glb"),glb("extra-props.glb"));
const V=(s:any)=>s.positions.length/3,T=(s:any)=>s.indices.length/3;
for(const o of L) planOf(o,new MeshSink(),false); // rozgrzanie
const inK=L.filter(o=>o.cell==="2:-1"); const ta:number[]=[],tb:number[]=[]; for(let r=0;r<9;r++){ const s=new MeshSink(),slots:any[]=[]; let a=performance.now(); planNearFrames(s,inK.map(o=>o.f),false,(x:any)=>slots.push(x)>0,()=>[]); bakeSlots(s,props,slots,false); planNearCanyon(s,inK.flatMap(o=>findSpans(o.f,en.acrossAt)),false,en.drawnGround); ta.push(performance.now()-a); const s2=new MeshSink(); a=performance.now(); for(const o of inK) planOf(o,s2,false); tb.push(performance.now()-a); } const med=(x:number[])=>+x.sort((a,b)=>a-b)[4]!.toFixed(1);
const own2=(o:any)=>!!OWN[o.b.id]; const repK:any={}; const cells:any={}; const el:any={}, famS:any={}; let ms=0; let acHit=0, acAll=0; const rows:any[]=[];
for(const o of L){ const s=new MeshSink(), l=new MeshSink(); const t0=performance.now(); const p=planOf(o,s,false); const dt=performance.now()-t0; ms+=dt; planOf(o,l,true); o.t=T(s);o.vx=V(s);o.lt=T(l);o.lv=V(l);
  const c=cells[o.cell]??=({n:0,t:0,v:0,lt:0,lv:0,ms:0}); c.n++;c.t+=o.t;c.v+=o.vx;c.lt+=o.lt;c.lv+=o.lv;c.ms+=dt;
  for(const e of p.res){ const x=el[e.name]??=({n:0,t:0}); x.n++;x.t+=e.t; }
  const fs=famS[o.fam]??=({n:0,t:0,v:0,lt:0,max:0,skip:0}); fs.n++;fs.t+=o.t;fs.v+=o.vx;fs.lt+=o.lt;fs.max=Math.max(fs.max,o.t);fs.skip+=p.skipped;
  const ac:any[]=[]; if(POOL[o.k]) { planWallClutter(new MeshSink(),o.f,(x:any)=>{ac.push(x);return true;}); for(const a of ac) if(a.kind==="ac-wall"){ acAll++; const hit=p.res.some((e:any)=>{ if(!["balkon","wykusz","loggia","parapet"].includes(e.name)) return false; const w=e.wall, u=((a.at.x-w.a.x)*(w.b.x-w.a.x)+(a.at.z-w.a.z)*(w.b.z-w.a.z))/w.length, off=Math.abs((a.at.x-w.a.x)*w.nx+(a.at.z-w.a.z)*w.nz); return off<.3&&u+.43>e.u0&&u-.43<e.u1&&a.at.y+.55>e.y0&&a.at.y<e.y1; }); if(hit) acHit++; } }
  if(POOL[o.k]&&POOL[o.k].length>1) for(const j of nearOf.get(o.i)!){ const n=F.get(j); if(j>o.i&&n.k===o.k){adj++; if(n.fam===o.fam){rep++; repK[o.k]=(repK[o.k]??0)+1; if(n.v===o.v) (globalThis as any).same=((globalThis as any).same??0)+1;}} }
  const byW:any={}; for(const e of p.res){ if(own2(o)&&kr(e.wall)) byW[e.name]=(byW[e.name]??0)+1; } rows.push({wy:o.wy,bk:own2(o)?o.bk:undefined,cab:(o.cab??[]).length,byW,ms:dt,id:o.b.id,look:o.f.b.look,d:o.b.district,cell:o.cell,k:o.k,fam:o.fam,v:o.v,t:o.t,vx:o.vx,lt:o.lt,skip:p.skipped,fr:o.fr.map((w:any)=>+w.length.toFixed(1)),rows:o.rows,x:mid(o.f.b.ring).x,z:mid(o.f.b.ring).z,name:o.b.name??"",el:p.res.reduce((a:any,e:any)=>{a[e.name]=(a[e.name]??0)+1;return a;},{})});
}
const box=(k:string)=>{const [i,j]=k.split(":").map(Number) as any;return{minX:i*128,maxX:i*128+128,minZ:j*128,maxZ:j*128+128};};
const near=(x:number,z:number,r:number)=>Object.entries(cells).filter(([k])=>distanceToBox(x,z,box(k))<r).reduce((a:any,[,c]:any)=>({kom:a.kom+1,t:a.t+c.t,v:a.v+c.v,lt:a.lt+c.lt,lv:a.lv+c.lv}),{kom:0,t:0,v:0,lt:0,lv:0});
const byCell=Object.entries(cells).sort((a:any,b:any)=>b[1].v-a[1].v).slice(0,5);
const out={czas:{dzis:med(ta),nowe:med(tb)},test0_90:near(0,0,90),famS,el,ms,adj,rep,repK,same:(globalThis as any).same??0,acAll,acHit,sum:L.reduce((a,o)=>({t:a.t+o.t,v:a.v+o.vx,lt:a.lt+o.lt,lv:a.lv+o.lv}),{t:0,v:0,lt:0,lv:0}),klinika170:near(320,-75,170),telefon80:near(270,-81,80),test0:near(0,0,170),byCell,kom:cells["2:-1"]};
writeFileSync(process.argv[2]!,JSON.stringify({out,rows})); console.log(JSON.stringify(out,null,1));
