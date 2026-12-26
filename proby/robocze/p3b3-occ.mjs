import {readFileSync} from 'node:fs';
const S='/tmp/claude-0/s/999399459739/scratchpad/';const D=JSON.parse(readFileSync(S+'p3b3-dump.json')),L=JSON.parse(readFileSync(process.argv[2]));
const ground=(x,z)=>D.ground[Math.round(x)-235]?.[Math.round(z)+120]??0;
const pt=(c,t)=>[c.a[0]+(c.b[0]-c.a[0])*t,c.a[1]+(c.b[1]-c.a[1])*t-Math.sin(t*Math.PI)*c.sag,c.a[2]+(c.b[2]-c.a[2])*t];
const items=(cs)=>cs.map(c=>({pts:Array.from({length:61},(_,i)=>pt(c,i/60)),l:c.l}));
const now=items(L),old=items(D.today.filter(c=>c.on).map(c=>{const q={a:[c.a.x,c.a.y,c.a.z],b:[c.b.x,c.b.y,c.b.z],sag:c.sag,l:[]};if(c.lanterns){const n=Math.max(3,Math.floor(c.w/1.6));for(let i=1;i<n;i++){const p=pt(q,i/n);q.l.push([p[0],p[1]-.2,p[2]])}}return q}));
// angular test: is point p hidden from e by cables (r .035) or lanterns (.115x.155)
const view=(e,set)=>{ // precompute in az/el
 const segs=[],box=[];for(const c of set){for(let i=0;i<60;i++)segs.push([c.pts[i],c.pts[i+1]]);box.push(...c.l)}
 return p=>{const dx=p[0]-e[0],dy=p[1]-e[1],dz=p[2]-e[2],l2=dx*dx+dz*dz,l=Math.sqrt(l2);
  for(const q of box){const t=((q[0]-e[0])*dx+(q[2]-e[2])*dz)/l2;if(t<=0||t>=1)continue;const off=Math.abs((q[0]-e[0])*dz-(q[2]-e[2])*dx)/l;if(off<.14&&Math.abs(e[1]+dy*t-q[1])<.17)return true}
  for(const [a,b] of segs){const s=(q)=>dx*(q[2]-e[2])-dz*(q[0]-e[0]);const s0=s(a),s1=s(b);if(s0*s1>0)continue;const k=s0/(s0-s1||1);const q=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];const t=((q[0]-e[0])*dx+(q[2]-e[2])*dz)/l2;if(t<=0||t>=1)continue;if(Math.abs(e[1]+dy*t-q[1])<.025)return true}return false}};
const axis=[[247,-67],[266,-72],[278,-75.5],[322,-83.5],[378,-96.5],[391,-98],[412,-99]];const zAt=x=>{let i=axis.findIndex(p=>p[0]>=x);if(i<1)i=1;const [p,q]=[axis[i-1],axis[i]];return p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0])};
let S0=0,S1=0;for(const h of D.sup){const n=h.p.length/3;const M=[0,0];const v=[];for(let i=0;i<n;i+=3)v.push([h.p[i*3],h.p[i*3+1],h.p[i*3+2]]);const cx=v.reduce((s,p)=>s+p[0],0)/v.length;
 console.log(h.id,'x',cx.toFixed(0),[-50,-20,20,50].map(d=>{const x=cx+d,z=zAt(x),e=[x,ground(x,z)+1.6,z];const r=[old,now].map(s=>{const f=view(e,s);return 100*v.filter(f).length/v.length});S0+=r[0]/36;S1+=r[1]/36;M[0]+=r[0]/4;M[1]+=r[1]/4;return `${d}: ${r.map(x=>x.toFixed(1)).join('->')}`}).join(' | '),'średnio',(M[1]-M[0]).toFixed(1))}console.log('razem',S0.toFixed(2),'->',S1.toFixed(2));
