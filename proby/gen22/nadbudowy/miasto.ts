import { src, frame, cellOf, E, M, FF, isLm, en } from "./swiat.ts"; import { writeFileSync } from "node:fs";
const { stackTiers, planNearVertical, planFarVertical, streetSide } = await import(M+"vertical-plan.ts") as any;
const { MeshSink } = await import(E+"mesh-sink.ts") as any;
const r=(x:number)=>+x.toFixed(2);
const inR=(p:any,ring:any[])=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)c=!c;}return c;};
const st:any={budynki:0,zRise:0,zNadbudowa:0,warstwy:0,szersza:0,niepodparta:0,osie:0,budSzersza:0,budNiepodparta:0,budOs:0,budZle:0,brakMiejsca:0,scietePrzez:0};
const dz:any={},hist:any={},kat:any=[]; let tri=0,vert=0,triF=0; const wys:number[]=[];
const lista:any[]=[]; let maxTri=0;
for(const [i,b] of src){ st.budynki++; const f=frame(i); const rise=f.b.rise??0; if(rise<=0) continue; st.zRise++;
 const tiers=isLm(f)?[]:stackTiers(f); const n=Math.round(rise/3); hist[n]=(hist[n]??0)+1; const d=b?.district??"?"; dz[d]??={rise:0,wys:0}; dz[d].rise++; if(n>=4)dz[d].wys++;
 if(!tiers.length){st.brakMiejsca++; lista.push({i,id:b?.id,n,d,brak:1}); continue;} st.zNadbudowa++;
 if(tiers.at(-1).y1<f.top+rise-.5) st.scietePrzez++;
 const s=new MeshSink(); planNearVertical(s,f); tri+=s.indices.length/3; vert+=s.vertexCount; maxTri=Math.max(maxTri,s.indices.length/3); const s2=new MeshSink(); planFarVertical(s2,f); triF+=s2.indices.length/3;
 let A=0,B=0,C=0; st.warstwy+=tiers.length;
 for(let k=1;k<tiers.length;k++){const t=tiers[k],u=tiers[k-1]; const wu=t.u1-t.u0,wv=t.v1-t.v0,pu=u.u1-u.u0,pv=u.v1-u.v0;
  if(wu>pu+.05||wv>pv+.05){A++;}
  const ou=Math.max(0,Math.min(t.u1,u.u1)-Math.max(t.u0,u.u0)),ov=Math.max(0,Math.min(t.v1,u.v1)-Math.max(t.v0,u.v0)); if(1-ou*ov/(wu*wv)>.01) B++;
  if(Math.abs((t.u0+t.u1)-(u.u0+u.u1))/2>.25) C++; }
 st.szersza+=A;st.niepodparta+=B;st.osie+=C;if(A)st.budSzersza++;if(B)st.budNiepodparta++;if(C)st.budOs++;if(A||B)st.budZle++;
 // kąt ściany ulicy do osi pudełka
 const w=f.walls.filter((w:any)=>!w.blind&&!w.edge).sort((a:any,b:any)=>b.length-a.length)[0]; if(w){const c=Math.abs(w.nx*f.box.ux+w.nz*f.box.uz); const a=Math.asin(Math.min(1,Math.min(c,Math.sqrt(1-c*c))))*180/Math.PI; if(a>3) kat.push(a);}
 // wypełnienie pudełka: pole obrysu / pole pudełka
 let ar=0;const R=f.b.ring;for(let q=0;q<R.length;q++){const a=R[q],c=R[(q+1)%R.length];ar+=a.x*c.z-c.x*a.z;} ar=Math.abs(ar)/2;
 lista.push({i,id:b?.id,n,d,use:f.b.use,ar:r(ar),wyp:r(ar/(4*f.box.halfLong*f.box.halfShort)),bl:r(2*f.box.halfLong),bs:r(2*f.box.halfShort),lm:(f.b.landmarks??[]).length,front:w?r(w.length):0});
}
console.log(st,dz,hist,{tri,vert,triF,maxTri},"ściana ulicy skręcona >3° względem pudełka",kat.length); 
writeFileSync("miasto.json",JSON.stringify(lista));
const L=lista.filter(x=>!x.brak); const q=(f:any)=>L.filter(f).length; console.log("wyp<0.75",q((x:any)=>x.wyp<.75),"wyp<0.6",q((x:any)=>x.wyp<.6),"bs<7",q((x:any)=>x.bs<7),"front<8",q((x:any)=>x.front<8),"lm",q((x:any)=>x.lm>0),"n>=4",q((x:any)=>x.n>=4));
