import { src, frame, isLm, M, cellOf } from "./swiat.ts"; import { writeFileSync } from "node:fs"; import { Sklad } from "./szkic2/sklad.mjs"; import { TYPY, ZAKRES, barwy } from "./szkic2/typy2.mjs"; import { podparcie } from "./szkic2/licz2.mjs";
const { stackTiers } = await import(M+"vertical-plan.ts") as any;
const inR=(x:number,z:number,R:any[])=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c;}return c;};
const dSeg=(x:number,z:number,a:any,b:any)=>{const X=b.x-a.x,Z=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*X+(z-a.z)*Z)/(X*X+Z*Z||1)));return Math.hypot(x-a.x-X*t,z-a.z-Z*t);};
const K:any[]=[]; const zab:any[]=[]; for(const [i] of src){const f=frame(i);if(isLm(f))zab.push(f.b.ring);}
for(const [i,b] of src){const f=frame(i);const rise=f.b.rise??0;if(rise<=0||isLm(f))continue;const R=f.b.ring;const n=Math.round(rise/3);
 let w=f.walls.filter((w:any)=>!w.blind&&!w.edge).sort((a:any,b:any)=>b.length-a.length)[0]??f.walls.slice().sort((a:any,b:any)=>b.length-a.length)[0];
 // oś frontu: najdłuższa krawędź obrysu, która leży w osi tej ściany
 let e:any=null;for(let q=0;q<R.length;q++){const a=R[q],c=R[(q+1)%R.length],l=Math.hypot(c.x-a.x,c.z-a.z);if(l<.5)continue;const zg=Math.abs(((c.x-a.x)*w.nx+(c.z-a.z)*w.nz)/l);const nx=(c.z-a.z)/l,nz=-(c.x-a.x)/l;const mx=(a.x+c.x)/2,mz=(a.z+c.z)/2;const zn=inR(mx+nx*.1,mz+nz*.1,R)?-1:1;if(zg<.12&&(nx*w.nx+nz*w.nz)*zn>0&&(!e||l>e.l))e={a,c,l,nx:nx*zn,nz:nz*zn};}
 if(!e){K.push({i,id:b?.id,n,d:b?.district,W:0,D:0,x:R[0].x,z:R[0].z});continue;}
 const ux=(e.c.x-e.a.x)/e.l,uz=(e.c.z-e.a.z)/e.l,st=.5;const bl=zab.filter(z=>z.some((p:any)=>Math.hypot(p.x-e.a.x,p.z-e.a.z)<60));
 const ok=(u:number,v:number)=>{const x=e.a.x+ux*u-e.nx*v,z=e.a.z+uz*u-e.nz*v;return inR(x,z,R)&&!bl.some((q:any[])=>inR(x,z,q)||q.some((p,k)=>dSeg(x,z,p,q[(k+1)%q.length])<5));};
 const N=Math.floor(e.l/st);const dep=Array.from({length:N+1},(_,k)=>{let v=.6;while(v<14.1&&ok(Math.min(e.l-.05,Math.max(.05,k*st)),v))v+=st;return v-.6;});
 let W=0,D=0;for(let a=0;a<=N;a++){let m=99;for(let c=a;c<=N;c++){m=Math.min(m,dep[c]);const w=(c-a)*st;if(m>=3.4&&w>=3.4&&Math.min(w,20)*Math.min(m,12)>Math.min(W,20)*Math.min(D,12)){W=w;D=m;}}}
 K.push({i,id:b?.id,n,d:b?.district,W,D,R,nx:e.nx,nz:e.nz,kom:cellOf.get(i),x:(e.a.x+e.c.x)/2,z:(e.a.z+e.c.z)/2,dzis:stackTiers(f).length});}
const T=(t:string,k:any)=>{const [a,b,w,d]=(ZAKRES as any)[t];return k.n>=a&&k.n<=b&&k.W>=w&&k.D>=d;};
const DZ:any={'shinsekai-7':[['kapsuly','arkada','warsztat','golebnik'],['jarzmo','kapsuly','nawis','akwedukt','wodociag']],targ:[['warsztat','arkada','kapsuly','golebnik'],['nawis','akwedukt','jarzmo','wodociag','kapsuly']],
 kanal:[['warsztat','golebnik','arkada','wodociag','kapsuly'],['wodociag','jarzmo','kapsuly','nawis']],doki:[['warsztat','golebnik','arkada','wodociag','kapsuly'],['wodociag','jarzmo','kapsuly','nawis']],czechowka:[['golebnik','warsztat','arkada','wodociag','kapsuly'],['wodociag','jarzmo','nawis','akwedukt','kapsuly']]};
const RESZTA=[['arkada','golebnik','warsztat','kapsuly'],['akwedukt','nawis','jarzmo','wodociag','kapsuly']];
const STALE:any={w67499280:'nawis',w67499274:'golebnik',w67499276:'warsztat',w67499277:'arkada',w67499278:'jarzmo',w66330644:'akwedukt',w66330638:'kapsuly',w67498760:'wodociag',r1156579:'arkada'};
// sąsiedzi z obrysów: odstęp do 0,6 m; naprzeciwko: fronty zwrócone ku sobie, do 26 m
const gap=(A:any[],B:any[])=>{let m=1e9;for(const [P,Q] of [[A,B],[B,A]])for(const p of P)for(let j=0;j<Q.length;j++)m=Math.min(m,dSeg(p.x,p.z,Q[j],Q[(j+1)%Q.length]));return m;};
const par=(a:any,b:any)=>a.nx!==undefined&&b.nx!==undefined&&a.nx*b.nx+a.nz*b.nz<-.5&&(b.x-a.x)*a.nx+(b.z-a.z)*a.nz>0;
K.forEach(k=>{k.s=[];k.u=[];});for(let a=0;a<K.length;a++)for(let b=a+1;b<K.length;b++){const A=K[a],B=K[b];if(Math.hypot(A.x-B.x,A.z-B.z)>70)continue;if(gap(A.R,B.R)<=.6){A.s.push(B);B.s.push(A);}else if(Math.hypot(A.x-B.x,A.z-B.z)<=26&&par(A,B)){A.u.push(B);B.u.push(A);}}
for(const k of K)k.t=STALE[k.id];const L:any={};let pow=0,naprz=0;const reczne=new Set(Object.keys(STALE));
for(const k of K){if(k.t)continue;if(k.n===1){k.t=T('taras',k)?'taras':'osprzet';continue;}const c=[...(DZ[k.d]??RESZTA)[k.n>=4?1:0]].filter(t=>T(t,k));if(!c.length){k.t='osprzet';continue;}
 k.c=c;const koszt=(t:string)=>c.indexOf(t)+(k.s.some((q:any)=>q.t===t)?100:0)+(k.u.some((q:any)=>q.t===t)?10:0)+((k.i*7+c.indexOf(t)*3)%4)*.4;k.t=c.slice().sort((a,b)=>koszt(a)-koszt(b))[0];}
// druga runda: dom z powtórką bierze typ, którego sąsiedzi nie mają
for(let r=0;r<4;r++)for(const k of K)if(k.c&&k.s.some((q:any)=>q.t===k.t)){const w=k.c.find((t:string)=>!k.s.some((q:any)=>q.t===t));if(w)k.t=w;}
const typ=(t:string)=>!['taras','osprzet'].includes(t);for(const k of K){L[k.t]=(L[k.t]??0)+1;if(typ(k.t)){if(k.s.some((q:any)=>q.t===k.t))pow++;if(k.u.some((q:any)=>q.t===k.t))naprz++;}}
// prawdziwe bryły: wersja średnia i daleka na każdym domu
const koszt:any={},Z:any={zle:0,wisi:0,wysoko:0,wysieg:0,max1:0};const PEL:any={};
for(const k of K){k.tr=[60,30,0];k.vr=[120,60,0];if(k.t==='osprzet')continue;const o:any={L:k.W,b:k.W/Math.max(2,Math.round(k.W/2.9)),rise:k.n*3,D:Math.min(k.D,13)};if(k.t==='akwedukt'){o.u0=.6;o.u1=k.W-.6;o.D=Math.max(4.6,Math.min(8,k.D-3.2));}
 for(const lv of [2,1,0]){const S:any=new (Sklad as any)();S.L=lv;S.Lf=k.W;S.rama([0,0],[1,0],[0,1],0);(TYPY as any)[k.t](S,(barwy as any)(k.t,'#bcb2a0','#39ff8a'),o);k.tr[2-lv]=S.ile;k.vr[2-lv]=S.pos.length/3;
  if(lv===1){const p=podparcie(S);if(p.zle)Z.zle++,(Z.gdzie??=[]).push(k.t+' n'+k.n+' W'+k.W+' D'+k.D+' '+p.zle+' '+p.gdzie.slice(0,2));if(p.wiszace.length)Z.wisi++;if(S.wierzch.some(([,v,,t]:any)=>!t&&v>k.n*3+1e-6))Z.wysoko++;if(S.wierzch.some(([,,w]:any)=>w>.952))Z.wysieg++;if(S.ile>Z.max1){Z.max1=S.ile;Z.gm=k.t+' n'+k.n+' W'+k.W;}}}}
const dyst=(k:any)=>{const [cx,cz]=k.kom.split(':').map(Number);return Math.hypot(Math.max(cx*128,-cx*128-128,0),Math.max(cz*128,-cz*128-128,0));};
const rd=(k:any)=>reczne.has(k.id);const suma=(F:any,g:any)=>K.filter(F).reduce((a,k)=>a+g(k),0);
console.log(K.length,L);console.log('powtórki u stykających się',pow,'naprzeciwko',naprz,'par sąsiadów',K.reduce((a,k)=>a+k.s.length,0)/2);console.log('kontrola wersji średniej w całym mieście',Z);
console.log('test (0,0): domów blisko',K.filter(k=>dyst(k)<170).length,'trójkąty blisko średnie',suma((k:any)=>dyst(k)<170,(k:any)=>k.tr[1]),'z pełną dziewiątką',suma((k:any)=>dyst(k)<170,(k:any)=>rd(k)?k.tr[0]:k.tr[1]),'daleko całe miasto',suma(()=>true,(k:any)=>k.tr[2]));
console.log('wierzchołki szkicu blisko średnie',suma((k:any)=>dyst(k)<170,(k:any)=>k.vr[1]),'daleko',suma(()=>true,(k:any)=>k.vr[2]));
const kom:any={};for(const k of K)(kom[k.kom]??=[]).push(k);console.log('najcięższe komórki',Object.entries(kom).map(([c,v]:any)=>[c,v.length,v.reduce((a:number,k:any)=>a+k.tr[1],0),v.reduce((a:number,k:any)=>a+(rd(k)?k.tr[0]:k.tr[1]),0)]).sort((a:any,b:any)=>b[2]-a[2]).slice(0,4));
// talerz: dziś i po zmianie (dach 8 × 8 m z miejscem)
const PLASKI:any={nawis:[1,1],kapsuly:[1,.45],jarzmo:[0,0],akwedukt:[0,0],arkada:[1,.4],taras:[0,0],golebnik:[0,0],warsztat:[0,0],wodociag:[0,0],osprzet:[1,1]};
const { planNearVertical } = await import(M+"vertical-plan.ts") as any; const { MeshSink } = await import(M.replace("mapcity/","")+"mesh-sink.ts") as any;let dz=0,po=0,poS=0;const V=(F:any,far:boolean)=>K.filter(F).reduce((a,k)=>{const q=new MeshSink();(far?pf:planNearVertical)(q,frame(k.i));return a+q.vertexCount;},0);const pf=(await import(M+'vertical-plan.ts') as any).planFarVertical;console.log('DZIŚ w grze, wierzchołki: test blisko',V((k:any)=>dyst(k)<170,false),'daleko miasto',V(()=>true,true),'komórka 2:-1 blisko',V((k:any)=>k.kom==='2:-1',false),'5:5',V((k:any)=>k.kom==='5:5',false));
for(const k of K){const S:any[]=[];planNearVertical(new MeshSink(),frame(k.i),(q:any)=>{S.push(q);return true;});if(!S.some(q=>q.kind==='dish-big'))continue;dz++;const [a,b]=PLASKI[k.t];if(k.W*a>=8&&k.D*b>=8)po++;else if(k.D>=13&&k.W>=8||rd(k)&&k.t==='wodociag')poS++;}
console.log('talerz: dziś',dz,'zostaje na dachu nadbudowy',po,'przechodzi na dach domu za nadbudową albo pomost',poS);
writeFileSync('przydzial2.json',JSON.stringify(K.map(({i,id,n,d,W,D,t,tr})=>({i,id,n,d,W,D,t,tr}))));
