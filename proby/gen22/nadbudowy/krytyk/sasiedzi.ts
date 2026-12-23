import { src, frame, cellOf, E, M, isLm, en } from "../swiat.ts"; import { readFileSync } from "node:fs";
const { stackTiers } = await import(M+"vertical-plan.ts") as any;
const K=JSON.parse(readFileSync("../przydzial.json","utf8")) as any[]; const by=new Map(K.map(k=>[k.i,k]));
const seg=(p:any,a:any,b:any)=>{const X=b.x-a.x,Z=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*X+(p.z-a.z)*Z)/(X*X+Z*Z||1)));return Math.hypot(p.x-a.x-X*t,p.z-a.z-Z*t);};
const dist=(A:any[],B:any[])=>{let d=1e9;for(const [P,Q] of [[A,B],[B,A]])for(const p of P)for(let i=0;i<Q.length;i++)d=Math.min(d,seg(p,Q[i],Q[(i+1)%Q.length]));return d;};
const R=new Map(K.map(k=>[k.i,frame(k.i).b.ring]));let styk=0,pow=0;const typy:any={},prz:any[]=[];
for(let a=0;a<K.length;a++)for(let b=a+1;b<K.length;b++){const A=en.buildings.get(K[a].i).bounds,B=en.buildings.get(K[b].i).bounds;if(A.minX>B.maxX+1||B.minX>A.maxX+1||A.minZ>B.maxZ+1||B.minZ>A.maxZ+1)continue;if(dist(R.get(K[a].i)!,R.get(K[b].i)!)>.6)continue;styk++;if(K[a].t===K[b].t){typy[K[a].t]=(typy[K[a].t]??0)+1;if(!['taras','osprzet'].includes(K[a].t)){pow++;prz.push([K[a].id,K[b].id,K[a].t]);}}}
console.log('pary stykające się',styk,'ten sam typ',typy,'bez tarasu',pow,prz.slice(0,8));
// kondygnacje na typ
const h:any={};for(const k of K)((h[k.t]??={})[k.n]??=0,h[k.t][k.n]++);console.log(h);
// komórki bliskie testu (0,0)
const near:any[]=[];const cells=new Set<string>();for(const [i] of src)cells.add(cellOf.get(i)!);
for(const NEAR of [90,120,150,180]){let n=0,t=0;for(const k of K){const [cx,cz]=cellOf.get(k.i)!.split(':').map(Number);const S=128;const x0=cx*S,z0=cz*S;const d=Math.hypot(Math.max(x0,-x0-S,0),Math.max(z0,-z0-S,0));if(d<NEAR){n++;}}console.log('near',NEAR,'domów z rise w komórkach bliskich testu',n);}
// kliniki: ile domów z rise w komórce 2:-1
console.log('komórka 2:-1',K.filter(k=>cellOf.get(k.i)==='2:-1').length, 'dach spadzisty wśród osprzętu/tarasu bez dzisiejszych warstw', K.filter(k=>['osprzet','taras'].includes(k.t)&&(frame(k.i).b.roof??0)>.3).length, 'wszystkie rise z dachem spadzistym', K.filter(k=>(frame(k.i).b.roof??0)>.3).length,'dziś puste i spadziste',K.filter(k=>(frame(k.i).b.roof??0)>.3&&!stackTiers(frame(k.i)).length).length);
for(const id of ['w67498760','r1156579','w67499277','w67499278','w66330644']){const k=K.find(k=>k.id===id);const f=frame(k.i);console.log(id,'landmarks',JSON.stringify((f.b.landmarks??[]).map((l:any)=>({top:l.top,ring:l.ring.map((p:any)=>[+p.x.toFixed(1),+p.z.toFixed(1)])}))),'topdomu',f.top,'dach',f.b.roof, f.style.roof,f.style.attic);}
