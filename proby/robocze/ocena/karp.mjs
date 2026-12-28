import { Siatka, v, hex, splajn } from './siatka.mjs';
const R=12.2; // dach
const KOSC=hex('#f4e7cf'),KOSC2=hex('#cdb7b4'),CZ=hex('#e2401c'),CZ2=hex('#9c2430'),ZL=hex('#f0a63a'),TUSZ=hex('#0d0b14'),STAL=hex('#3a3f52');
const NEON=hex('#ff4a1e'),CYJAN=hex('#4fe6ff'),ROZ=hex('#ff3d8b');
// Ryba leży w płaszczyźnie pochylonej o 30 stopni ku ulicy, więc przechodzień widzi bok, a nie sam brzuch.
export const NACH=30*Math.PI/180;const cL=Math.cos(NACH),sL=Math.sin(NACH);const G=[0,cL,sL],S=[0,-sL,cL];
const W0=-1.95,V0=.75;const PL=(u,h,b=0)=>[u,R+V0+h*cL-b*sL,W0+h*sL+b*cL];const D=([u,h,b])=>[u,h*cL-b*sL,h*sL+b*cL];
// Oś od pyska do nasady ogona: u, wysokość w płaszczyźnie, wychylenie głowy ku ulicy
const OSP=[[5.95,3.0,.75],[7.1,4.0,.55],[8.9,4.6,.15],[10.8,3.9,-.2],[12.5,2.8,-.25],[13.9,2.75,0],[14.9,3.65,.25]];
const OS=(pl)=>splajn(OSP.map((p)=>PL(p[0],p[1],pl??p[2])),16);
const os4=(O)=>{const d=[0];for(let i=1;i<O.length;i++)d.push(d[i-1]+v.len(v.sub(O[i],O[i-1])));const L=d.at(-1);const at=(t)=>{const s=Math.max(0,Math.min(1,t))*L;let i=1;while(i<O.length-1&&d[i]<s)i++;return v.mix(O[i-1],O[i],(s-d[i-1])/(d[i]-d[i-1]))};return{L,at,T:(t)=>v.n(v.sub(at(Math.min(1,t+.01)),at(Math.max(0,t-.01))))}};
const HMAX=1.16;
const h=(t)=>HMAX*(t<.3?Math.pow(Math.sin((t+.018)/.318*Math.PI/2),.62):(1-Math.pow((t-.3)/.7,1.45))*.80+.20);
export const cialo=(pl)=>{const O=os4(OS(pl));
 // punkt skóry: t wzdłuż, f kąt: 0 = ku ulicy, +90 = grzbiet, -90 = brzuch, 180 = tył; e: ponad skórę
 const baza=(t)=>{const T=O.T(t);let up=v.sub(G,T.map((x)=>x*v.dot(T,G)));up=v.n(up);const bok=v.n(v.cross(T,up)),b=v.dot(bok,S)>0?bok:bok.map((x)=>-x);return{T,up,b}};
 const pt=(t,f,e=0,sp=.70)=>{const{up,b}=baza(t),c=O.at(t),r=h(t),a=f*Math.PI/180;const y=Math.sin(a)*(r+e),z=Math.cos(a)*(r*sp+e);return v.add(v.add(c,up,y),b,z)};
 return{O,pt,baza,L:O.L}};
const plama=(t,f)=>[[.27,55,.085,62],[.50,75,.10,75],[.74,60,.075,95],[.40,-30,.04,28],[.96,0,.05,200]].some(([a,b,c,d])=>((t-a)/c)**2+((f-b)/d)**2<1);
// Płetwa: wachlarz od podstawy A..B; k(q) kierunek promienia w układzie (oś, góra, bok), dl długość
const pletwa=(s,{A,B,kon,prom,kol,kol2,lit=0,rant=null,dwie=true,licz=true})=>{const K=Array.from({length:prom+1},(_,i)=>kon(i/prom,i)),P=Array.from({length:prom+1},(_,i)=>v.mix(A,B,i/prom));for(let i=0;i<prom;i++)s.wiel([P[i],P[i+1],K[i+1],K[i]],(p)=>(i%2?kol:kol2),{lit,dwie,licz});if(rant)s.rura([P[0],...K,P[prom]],rant.r,rant.kol,{lit:rant.lit??1});return{K,P}};
const pletwy=(c)=>{const{pt,O,baza}=c;const T1=O.T(1),b1=baza(1),kon=(P,dirs,dl)=>(q,i)=>{const d=dirs(q);return v.add(P(q),v.n(d),dl*(.72+.28*Math.sin(q*Math.PI))*(i%2?.9:1.05))};
 const mixd=(a,b)=>(q)=>v.mix(a,b,q);const gora=G,p1=pt(.985,85),p2=pt(.985,-85),c1=O.at(1);
 return{
  ogonG:{A:p1,B:c1,kon:kon((q)=>v.mix(p1,c1,q),mixd(v.add(T1.map((x)=>x*.45),gora,1.0),v.add(T1,D([0,.25,.3]))),2.75),prom:6},
  ogonD:{A:c1,B:p2,kon:kon((q)=>v.mix(c1,p2,q),mixd(v.add(T1,D([0,-.05,.4])),v.add(T1.map((x)=>x*.9),gora,-.85)),2.35),prom:6},
  grzbiet:{A:pt(.30,90,-.05),B:pt(.66,90,-.05),kon:(q,i)=>{const t=.30+.36*q;return v.add(pt(t+.07,90),baza(t).up,(.92-.52*q)*(i%2?.93:1.05)*Math.min(1,.55+q*3))},prom:8},
  piersL:{A:pt(.27,-28,.02),B:pt(.32,-48,.02),kon:(q,i)=>{const b=baza(.3);const d=v.n(v.add(v.add(b.T.map((x)=>x*(.45+.75*q)),b.up,-.75+.35*q),b.b,.85-.35*q));return v.add(v.mix(pt(.27,-28),pt(.32,-48),q),d,1.5*(.75+.25*Math.sin(q*Math.PI))*(i%2?.92:1.05))},prom:6},
  brzuch:{A:pt(.56,-80),B:pt(.62,-84),kon:(q,i)=>{const b=baza(.6);const d=v.n(v.add(v.add(b.T.map((x)=>x*(.5+.8*q)),b.up,-1),b.b,.3));return v.add(v.mix(pt(.56,-80),pt(.62,-84),q),d,.95*(i%2?.9:1.05))},prom:4},
  odbyt:{A:pt(.80,-85),B:pt(.86,-85),kon:(q,i)=>{const b=baza(.83);const d=v.n(v.add(b.T.map((x)=>x*(.5+.9*q)),b.up,-1));return v.add(v.mix(pt(.80,-85),pt(.86,-85),q),d,.7*(i%2?.9:1.05))},prom:3}}};
const wasy=(c)=>[[.03,-30,[-.35,-.75,.55],1.35],[.055,-48,[.1,-.95,.35],1.05]].map(([t,f,d,l])=>{const a=c.pt(t,f,0),dd=v.n(D(d));return Array.from({length:6},(_,i)=>{const q=i/5;return v.add(v.add(a,dd,l*q),D([Math.sin(q*4)*-.22,-.25*q*q,0]))})});
const wspornik=(s,c)=>{ // dwa słupy ze stali na tarasie i belka pod brzuchem
 s.czesc('wspornik');for(const t of [.36,.70]){const p=c.pt(t,-90,-.05);s.rura([[p[0],R+.05,p[2]-.25],[p[0],p[1]-.05,p[2]]],.085,STAL,{b:4});s.pud(p[0]-.28,p[0]+.28,R,R+.12,p[2]-.55,p[2]+.05,STAL,{sc:'flrt'});}
 const a=c.pt(.36,-90),b=c.pt(.70,-90);s.rura([[a[0],R+.9,a[2]-.2],[b[0],R+.9,b[2]-.2]],.05,STAL,{b:4});s.rura([[a[0],R+.1,a[2]-.2],[b[0],R+.9,b[2]-.2]],.035,STAL,{b:3});};

export const rzezba=(noc=true)=>{const J=noc?.62:1.5,lit=noc?1:0;const s=new Siatka('koi'),c=cialo(),{pt}=c;
 // spód pod łuskami: czarny, więc szczeliny same są kreską
 s.czesc('spód');{const n=16,m=8,q=(i,k)=>{const t=.02+i/n*.98;return pt(t,k/m*360,-.05)};for(let i=0;i<n;i++)for(let k=0;k<m;k++)s.wiel([q(i,k),q(i,k+1),q(i+1,k+1),q(i+1,k)],TUSZ,{hint:v.sub(q(i,k),c.O.at(.02+(i+.5)/n*.98))});}
 // łuski: tarcza z trzema płaskimi polami cienia zależnie od kąta
 s.czesc('łuski');const rz=13,t0=.235,t1=.985;for(let i=0;i<rz;i++){const t=t0+(t1-t0)*i/rz,dt=(t1-t0)/rz*1.26,obw=h(t),m=Math.max(6,Math.round(5+7*obw/HMAX));for(let k=0;k<m;k++){const df=360/m,f=((k+(i%2)*.5)*df+90)%360,g=f>180?f-360:f;const e0=.012,e1=.10,sz=.455*df;
  const P=[pt(t,f-sz,e0),pt(t,f+sz,e0),pt(t+dt*.62,f+sz*.96,e1),pt(t+dt,f,e1+.015),pt(t+dt*.62,f-sz*.96,e1)];const cz=plama(t+dt/2,g>180?g-360:g)||(Math.abs(g)>90&&plama(t+dt/2,180-Math.abs(g)));const sw=g>-38&&g<150?1.0:g<-150?.8:.55;const b=cz?(sw<.7?CZ2:CZ):(sw<.7?KOSC2:KOSC);s.wiel(P,b.map((x)=>J*x*(sw<.7?.72:sw)*((i*3+k)%5===0?.88:1)),{hint:v.sub(P[3],c.O.at(t+dt/2)),lit,licz:false});}}
 // głowa: gładkie blachy, policzek osobno
 s.czesc('głowa');{const F=[-180,-140,-100,-62,-25,8,38,68,90,125,155,180],Tt=[0,.045,.10,.165,.245],q=(a,f,e=.03)=>pt(a+(a>.2?.018*Math.cos(f*Math.PI/180):0),f,e+(a>.2?.05:0));for(let i=0;i<4;i++)for(let k=0;k<F.length-1;k++){const f=(F[k]+F[k+1])/2,cz=f>30&&f<150&&i>0;const sw=f>-40&&f<150?1:.55;const b=cz?CZ:sw<.7?KOSC2.map((x)=>x*.7):KOSC;s.wiel([q(Tt[i],F[k]),q(Tt[i],F[k+1]),q(Tt[i+1],F[k+1]),q(Tt[i+1],F[k])],b.map((x)=>J*x*(sw<.7?.9:sw)),{hint:v.sub(pt((Tt[i]+Tt[i+1])/2,f),c.O.at((Tt[i]+Tt[i+1])/2)),lit,licz:false});}
  s.wiel(F.slice(0,-1).map((f)=>q(0,f)),TUSZ,{hint:[-1,0,.6]});
  s.rura(Array.from({length:7},(_,i)=>{const f=-75+i*25;return pt(.232+.018*Math.cos(f*Math.PI/180),f,.11)}),.05,TUSZ);
  s.rura(Array.from({length:5},(_,i)=>pt(.012+i*.02,-22-i*7,.05)),.045,TUSZ); // pysk
 }
 s.czesc('oko');{const f=14,t=.105,o=pt(t,f,.06),N=v.n(v.sub(pt(t,f,.3),pt(t,f,0))),X=v.n(v.cross(N,[0,1,0])),Y=v.cross(X,N),kr=(r,e,n=10)=>Array.from({length:n},(_,i)=>v.add(v.add(v.add(o,X,Math.cos(i/n*6.283)*r),Y,Math.sin(i/n*6.283)*r),N,e));s.wiel(kr(.235,.03),TUSZ,{hint:N});s.wiel(kr(.18,.045),hex('#ffd98a'),{hint:N,lit:1.1});s.wiel(kr(.095,.06,8).map((p)=>v.add(p,[-.03,.0,0])),TUSZ,{hint:N});}
 const p=pletwy(c);s.czesc('płetwy');for(const n in p)pletwa(s,{...p[n],kol:CZ.map((x)=>x*J),kol2:(n==='grzbiet'?CZ2:ZL).map((x)=>x*J*.95),lit,licz:false});
 // neon: cienka rurka tylko tam, gdzie niesie obrys
 s.czesc('neon');const L=.042;const kont=(n)=>{const q=p[n];const K=Array.from({length:q.prom+1},(_,i)=>q.kon(i/q.prom,i));return[q.A,...K,q.B]};
 for(const n of ['ogonG','ogonD','grzbiet','piersL'])s.rura(kont(n).map((x)=>v.add(x,[0,0,.03])),L,NEON,{lit:1.25});
 s.rura(Array.from({length:7},(_,i)=>pt(i/6*.29,86-i*0,.09)),L,NEON,{lit:1.25});s.rura(Array.from({length:7},(_,i)=>pt(.66+i/6*.33,88,.09)),L,NEON,{lit:1.25});
 s.rura(Array.from({length:15},(_,i)=>pt(.02+i/14*.95,-74,.09)),L,ROZ,{lit:1.1});
 for(const w of wasy(c))s.rura(w,(q)=>.05-.03*q,NEON,{lit:1.2});
 wspornik(s,c);return s;};

export const neon=()=>{const s=new Siatka('koi'),c=cialo(0),{pt,O}=c;const L=.039;const pl=(p)=>{const q=[p[0],p[1]-R-V0,p[2]-W0];const h=q[1]*cL+q[2]*sL;return PL(p[0],h,0)};const tyl=(p,e)=>v.add(pl(p),S,e);
 const l=(p,kol,r=L,lit=1.3)=>s.rura(p.map((x)=>pl(x)),r,kol,{lit});
 s.czesc('rurki');l(Array.from({length:22},(_,i)=>pt(i/21,90)),NEON);l(Array.from({length:18},(_,i)=>pt(i/17,-90)),NEON);
 l([pt(0,90),pt(0,30),pt(0,-30),pt(0,-90)],NEON);
 const p=pletwy(c);for(const n of ['ogonG','ogonD','grzbiet','brzuch','odbyt','piersL']){const q=p[n];l([q.A,...Array.from({length:q.prom+1},(_,i)=>q.kon(i/q.prom,i)),q.B],n==='piersL'?ROZ:NEON);}
 for(const n of ['ogonG','ogonD'])for(const i of [2,4]){const q=p[n];l([v.mix(q.A,q.B,i/6),q.kon(i/6,i)],ROZ,.022,1.1);}
 const skr=(t,f)=>{const a=pt(t,90),b=pt(t,-90);return v.mix(b,a,(f+1)/2)};
 l(Array.from({length:8},(_,i)=>{const f=.92-i/7*1.84;return skr(.215+.035*Math.sqrt(1-f*f),f)}),NEON);
 for(let i=0;i<9;i++){const t=.31+i*.068,m=h(t)>.75?4:h(t)>.5?3:2;for(let k=0;k<m;k++){const f0=-1+(k+.5+(i%2)*.0)*2/m,hw=.82/m;if((k+i)%2)continue;l([skr(t,f0-hw),skr(t+.032,f0-hw*.45),skr(t+.04,f0),skr(t+.032,f0+hw*.45),skr(t,f0+hw)].map((x)=>x),plama(t,f0*80)?NEON:CYJAN,.019,1.1);}}
 {const e=skr(.105,.28);l(Array.from({length:10},(_,i)=>v.add(e,D([Math.cos(i/9*6.283)*.2,Math.sin(i/9*6.283)*.2,0]))),CYJAN);}
 for(const w of wasy(c))l(w,ROZ,.026);
 s.czesc('rama');const B=-.16;for(const f of [.55,-.55])s.rura(Array.from({length:9},(_,i)=>{return tyl(skr(.06+i*.115,f),B)}),.045,STAL,{b:4});for(let i=0;i<7;i++){const a=skr(.12+i*.13,.95),b=skr(.12+i*.13,-.95);s.rura([tyl(a,B),tyl(b,B)],.04,STAL,{b:4});}
 for(const t of [.18,.42,.66,.93]){const a=skr(t,-.55);const x=tyl(a,B);s.rura([[x[0],R,x[2]-.1],x],.07,STAL,{b:4});s.rura([[x[0],R,x[2]-1.2],v.add(x,[0,-.2,0])],.045,STAL,{b:3});}
 return s;};

export const holo=()=>{const s=new Siatka('koi'),c=cialo(),{pt}=c;s.czesc('ciało');const n=24,m=14;s.gladkie=true;
 const A=hex('#ff5a2a'),Bi=hex('#8fe8ff');const q=(i,k)=>pt(i/n,k/m*360,0);const kolo=(t,f)=>plama(t,f>180?f-360:f)||(f>90&&f<270&&plama(t,180-f))?A:Bi;
 for(let i=0;i<n;i++)for(let k=0;k<m;k++){const t=(i+.5)/n,f=(k+.5)/m*360;const nn=(a,b)=>v.n(v.sub(pt(a/n,b/m*360,.2),pt(a/n,b/m*360,0)));s.wiel([q(i,k),q(i,k+1),q(i+1,k+1),q(i+1,k)],kolo(t,f),{hint:v.sub(q(i,k),c.O.at(t)),alfa:1,lit:0});}
 const p=pletwy(c);s.czesc('płetwy');for(const k in p)pletwa(s,{...p[k],kol:A,kol2:hex('#ff9a4a')});
 s.czesc('oko i skrzela');{const f=14,t=.105,o=pt(t,f,.05),N=v.n(v.sub(pt(t,f,.3),pt(t,f,0))),X=v.n(v.cross(N,[0,1,0])),Y=v.cross(X,N);for(const r0 of [.2,.09])s.rura(Array.from({length:11},(_,i)=>v.add(v.add(o,X,Math.cos(i/10*6.283)*r0),Y,Math.sin(i/10*6.283)*r0)),.035,[1.7,1.5,1.0]);
  s.rura(Array.from({length:9},(_,i)=>{const f=-80+i*21;return pt(.232+.018*Math.cos(f*Math.PI/180),f,.04)}),.035,[1.0,1.7,1.8]);for(const w of wasy(c))s.rura(w,.03,[1.7,.6,.3]);for(let i=0;i<8;i++)for(let j=0;j<3;j++){const t=.31+i*.075,f=-38+j*38+(i%2)*19;s.rura([pt(t,f-13,.03),pt(t+.028,f,.03),pt(t,f+13,.03)],.02,[.8,1.4,1.5]);}}
 const r=new Siatka('koi');r.czesc('projektor');r.pud(7.6,13.9,R,R+.28,-1.35,-.95,STAL,{sc:'flrt'});for(let i=0;i<4;i++){const u=8.3+i*1.62;r.pud(u-.28,u+.28,R+.28,R+.44,-1.3,-1.0,TUSZ,{sc:'flrt'});r.pud(u-.2,u+.2,R+.44,R+.47,-1.25,-1.05,Bi,{sc:'ft',lit:1.3});}
 return{s,r};};
