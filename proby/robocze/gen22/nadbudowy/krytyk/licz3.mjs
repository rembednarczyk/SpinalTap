import {readFileSync} from 'node:fs'; import {Sklad} from '../szkic/sklad.mjs'; import {DOMY,zbuduj} from '../szkic/typy.mjs';
const D=Object.fromEntries(JSON.parse(readFileSync('../dziewiec.json')).map(x=>[x.id,x])),T=JSON.parse(readFileSync('../tlo.json'));
const inR=(p,R)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const od=(p,R)=>{let d=1e9;R.forEach((a,i)=>{const b=R[(i+1)%R.length],l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l));d=Math.min(d,Math.hypot(p[0]-a[0]-t*(b[0]-a[0]),p[1]-a[1]-t*(b[1]-a[1])));});return d;};
for(const d of DOMY){const dom=D[d.id],S=zbuduj(new Sklad(),d,dom,2),R=dom.ring.map(([x,z])=>[x,-z]);
 let mf=0,maxH=0,mastH=0,uMin=1e9,uMax=-1e9,wMin=1e9,wMax=-1e9,out=0,outNb={},vv=S.pos.length/3,lift=0;
 for(const [u,v,w,t] of S.wierzch){if(!t){maxH=Math.max(maxH,v);uMin=Math.min(uMin,u);uMax=Math.max(uMax,u);wMin=Math.min(wMin,w);wMax=Math.max(wMax,w);}else mastH=Math.max(mastH,v);
  const q=S.p([u,v,w]);const P=[q[0],q[2]];if(!inR(P,R)){out=Math.max(out,od(P,R));for(const n of T){if(n.id===d.id)continue;const N=n.ring.map(([x,z])=>[x,-z]);if(inR(P,N)&&od(P,N)>.05)outNb[n.id]=Math.max(outNb[n.id]??0,od(P,N));}}}
 console.log(d.id,d.typ,'top',dom.top,'rise',dom.rise,'maxV',maxH.toFixed(2),'maszt',mastH.toFixed(2),'u',uMin.toFixed(2),uMax.toFixed(2),'w',wMin.toFixed(2),wMax.toFixed(2),'poza max',out.toFixed(2),'w sasiedzie',JSON.stringify(outNb),'fronty',JSON.stringify(dom.fronts.map(f=>[f.len,f.bay])),'hooks',JSON.stringify(dom.hooks),'slots',dom.slots.join());}
