import { src, frame, isLm, M } from "./swiat.ts"; import { writeFileSync } from "node:fs";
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
 K.push({i,id:b?.id,n,d:b?.district,W,D,x:(e.a.x+e.c.x)/2,z:(e.a.z+e.c.z)/2,dzis:stackTiers(f).length});}
const T:any={golebnik:(k:any)=>k.W>=3.4&&k.D>=3.4,kapsuly:(k:any)=>k.W>=5&&k.D>=4&&k.n>=2,warsztat:(k:any)=>k.W>=5&&k.D>=5&&k.n<=3,arkada:(k:any)=>k.W>=6&&k.D>=6&&k.n<=4,jarzmo:(k:any)=>k.W>=8.5&&k.D>=7&&k.n>=4,nawis:(k:any)=>k.W>=11&&k.D>=8&&k.n>=4&&k.n<=6,akwedukt:(k:any)=>k.W>=13&&k.D>=6&&k.n>=4,wodociag:(k:any)=>k.W>=9&&k.D>=6&&k.n>=3&&k.n<=5};
const DZ:any={'shinsekai-7':[['kapsuly','arkada','warsztat','golebnik'],['jarzmo','kapsuly','nawis','akwedukt','wodociag']],targ:[['warsztat','arkada','kapsuly','golebnik'],['nawis','akwedukt','jarzmo','wodociag','kapsuly']],
 kanal:[['warsztat','golebnik','arkada','kapsuly'],['wodociag','jarzmo','kapsuly']],doki:[['warsztat','golebnik','arkada'],['wodociag','jarzmo','kapsuly']],czechowka:[['golebnik','warsztat','arkada','kapsuly'],['wodociag','jarzmo','nawis','kapsuly','akwedukt']]};
const RESZTA=[['arkada','golebnik','warsztat'],['akwedukt','nawis','wodociag','jarzmo','kapsuly']];
const STALE:any={w67499280:'nawis',w67499274:'golebnik',w67499276:'warsztat',w67499277:'arkada',w67499278:'jarzmo',w66330644:'akwedukt',w66330638:'kapsuly',w67498760:'wodociag',r1156579:'arkada'};
let pow=0;const L:any={},LD:any={};for(const k of K)k.t=STALE[k.id];
for(const k of K){if(!k.t){if(k.W<3.4||k.D<3.4)k.t='osprzet';else if(k.n===1)k.t=k.W>=5?'taras':'osprzet';else{const kol=(DZ[k.d]??RESZTA)[k.n>=4?1:0];const c=[...kol,'golebnik'].filter(t=>T[t](k));const s=K.filter(q=>q!==k&&q.t&&Math.hypot(q.x-k.x,q.z-k.z)<22).map(q=>q.t);const o=c.length?(k.i*7)%Math.min(2,c.length):0;const r=[...c.slice(o),...c.slice(0,o)];k.t=r.find(t=>!s.includes(t))??r[0]??'osprzet';if(s.includes(k.t))pow++;}}
 L[k.t]=(L[k.t]??0)+1;(LD[k.d]??={})[k.t]=(LD[k.d][k.t]??0)+1;}
const TR:any={golebnik:[398,138,18],kapsuly:[810,347,30],warsztat:[293,185,23],arkada:[949,380,21],jarzmo:[550,338,28],nawis:[652,361,34],akwedukt:[1304,402,48],wodociag:[1316,421,76],taras:[260,110,10],osprzet:[60,30,0]};
const s=[0,1,2].map(j=>K.reduce((a,k)=>a+TR[k.t][j],0));console.log(K.length,L,'powtórki',pow);console.log(LD);console.log('trójkąty blisko/telefon/daleko',s);
console.log('bez nadbudowy dziś, a dostaje:',K.filter(k=>!k.dzis&&k.t!=='osprzet').length,'ma dziś, a schodzi do osprzętu:',K.filter(k=>k.dzis&&k.t==='osprzet').length);
console.log('wysokie n>=4 bez typu przytłaczającego',K.filter(k=>k.n>=4&&!['jarzmo','nawis','akwedukt','wodociag'].includes(k.t)).reduce((a:any,k)=>(a[k.t]=(a[k.t]??0)+1,a),{}));
for(const k of K)if(STALE[k.id])console.log(k.id,k.W,k.D,k.n);
writeFileSync('przydzial.json',JSON.stringify(K.map(({i,id,n,d,W,D,t})=>({i,id,n,d,W,D,t}))));
