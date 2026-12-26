import {readFileSync,writeFileSync} from 'node:fs';
const S='/tmp/claude-0/s/999399459739/scratchpad/';
const D=JSON.parse(readFileSync(S+'p3b3-dump.json'));
const los=(s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296})(+process.argv[2]||41);
const ground=(x,z)=>{const i=x-235,j=z+120,i0=Math.floor(i),j0=Math.floor(j),u=i-i0,v=j-j0,G=D.ground;const a=G[i0]?.[j0],b=G[i0+1]?.[j0],c=G[i0]?.[j0+1],d=G[i0+1]?.[j0+1];return Math.max(a,b,c,d)};
// triangles
const T=[];const grid=new Map();
for(const {what,t} of D.soup)for(let i=0;i<t.length;i+=9){const id=T.length;T.push({what,t:t.slice(i,i+9)});const q=t.slice(i,i+9);const x0=Math.floor(Math.min(q[0],q[3],q[6])-.4),x1=Math.floor(Math.max(q[0],q[3],q[6])+.4),z0=Math.floor(Math.min(q[2],q[5],q[8])-.4),z1=Math.floor(Math.max(q[2],q[5],q[8])+.4);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=x*1000+z;(grid.get(k)??grid.set(k,[]).get(k)).push(id)}}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function dpt(p,t){const a=[t[0],t[1],t[2]],b=[t[3],t[4],t[5]],c=[t[6],t[7],t[8]];const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a);const d1=dot(ab,ap),d2=dot(ac,ap);const at=(q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
if(d1<=0&&d2<=0)return at(a);const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return at(b);const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);return at([a[0]+ab[0]*v,a[1]+ab[1]*v,a[2]+ab[2]*v])}
const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return at(c);const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);return at([a[0]+ac[0]*w,a[1]+ac[1]*w,a[2]+ac[2]*w])}
const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/((d4-d3)+(d5-d6));return at([b[0]+(c[0]-b[0])*w,b[1]+(c[1]-b[1])*w,b[2]+(c[2]-b[2])*w])}
const den=va+vb+vc||1e-12,v=vb/den,w=vc/den;return at([a[0]+ab[0]*v+ac[0]*w,a[1]+ab[1]*v+ac[1]*w,a[2]+ab[2]*v+ac[2]*w])}
const why={};
const hit=(p,r)=>{for(const id of grid.get(Math.floor(p[0])*1000+Math.floor(p[2]))??[]){const {what,t}=T[id];if(Math.min(t[1],t[4],t[7])>p[1]+r||Math.max(t[1],t[4],t[7])<p[1]-r)continue;if(dpt(p,t)<r)return what}for(const s of D.slots){if(Math.hypot(s.at.x-p[0],s.at.y-p[1],s.at.z-p[2])<r+.55)return 'slot '+s.kind}return null};
const pt=(c,t)=>[c.a[0]+(c.b[0]-c.a[0])*t,c.a[1]+(c.b[1]-c.a[1])*t-Math.sin(t*Math.PI)*c.sag,c.a[2]+(c.b[2]-c.a[2])*t];
// walls to tie to
const W=[];for(const b of D.bl){if(b.landmark)continue;for(const w of b.walls){if(w.blind||Math.abs(w.n[1])<.7)continue;const L=Math.hypot(w.b.x-w.a.x,w.b.z-w.a.z);const mx=(w.a.x+w.b.x)/2,mz=(w.a.z+w.b.z)/2;
 const ax=mx<322?-69-(mx-253.8)*.30+(mx>279?0:0):-83.5-(mx-322)*.232;const s=w.n[1]<0?'N':'S';const off=s==='N'?mz-ax:ax-mz;if(off<2||off>22||L<1.5)continue;W.push({b,w,L,s})}}
const MIL=[];for(const b of D.bl)if(b.landmark)for(const w of b.walls){const L=Math.hypot(w.b.x-w.a.x,w.b.z-w.a.z);for(let u=0;u<=L;u+=.5)MIL.push([w.a.x+(w.b.x-w.a.x)*u/L,w.a.z+(w.b.z-w.a.z)*u/L])}
export const anchors=(s)=>{const out=[];for(const {b,w,L,s:q} of W){if(q!==s)continue;for(let u=.5;u<L-.4;u+=.25){const x=w.a.x+(w.b.x-w.a.x)*u/L,z=w.a.z+(w.b.z-w.a.z)*u/L;if(x<243||x>408)continue;if(MIL.some(m=>Math.hypot(m[0]-x,m[1]-z)<4))continue;const g=ground(x+w.n[0]*2,z+w.n[1]*2);for(let h=5.6;h<=9.21;h+=.2){const y=g+h;if(y>b.eave-.6)break;if(w.glass.some(q=>u>q[0]-.12&&u<q[1]+.12&&y>q[2]-.12&&y<q[3]+.12))continue;let bad=null;for(const o of [.12,.3,.5,.8]){bad=hit([x+w.n[0]*o,y-o*.1,z+w.n[1]*o],o<.2?.05:.12);if(bad)break}if(bad)continue;out.push({x,y,z,h,n:w.n,b:b.i})}}}return out};
const A={N:anchors('N'),S:anchors('S')};console.log('zaczepów',A.N.length,A.S.length);
export const lanterns=(c)=>{const out=[];const n=200;let s=.8,p=pt(c,0);let len=0;for(let i=1;i<=n;i++)len+=Math.hypot(...sub(pt(c,i/n),pt(c,(i-1)/n)));let at=0;for(let i=1;i<=n;i++){const q=pt(c,i/n),d=Math.hypot(...sub(q,p));while(s<at+d){if(s<=len-.6){const k=(s-at)/d;out.push([p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k-.27,p[2]+(q[2]-p[2])*k])}s+=1.55}at+=d;p=q}return out};
const placed=[];
const ok=(c)=>{const n=Math.ceil(c.len/.12);const pts=[];for(let i=0;i<=n;i++)pts.push(pt(c,i/n));
 for(const p of pts){const g=ground(p[0],p[2]);if(p[1]-g<3.5+(c.k?.43:.05)+.03)return 'grunt'}
 c.l=c.k?lanterns(c):[];
 for(const q of placed){for(const l of c.l){for(const m of q.l)if(Math.hypot(...sub(l,m))<.5)return 'lampion';}
  for(const l of c.l)for(const p of q.pts)if(Math.hypot(...sub(l,p))<.34)return 'kabel';for(const l of q.l)for(const p of pts)if(Math.hypot(...sub(l,p))<.34)return 'kabel';
  for(let i=4;i<pts.length-4;i++)for(const p of q.pts)if(Math.hypot(...sub(pts[i],p))<.12)return 'styk'}
 for(let i=0;i<=n;i++){const p=pts[i],da=(p[0]-c.a[0])*c.na[0]+(p[2]-c.a[2])*c.na[1],db=(p[0]-c.b[0])*c.nb[0]+(p[2]-c.b[2])*c.nb[1];if(Math.min(da,db)<.1)continue;const h=hit(p,.1);if(h)return 'k '+h}
 for(const l of c.l)for(const o of [-.1,.1]){const h=hit([l[0],l[1]+o,l[2]],.27);if(h)return 'l '+h}
 c.pts=pts;return null};

const RAYS=[];const axis=[[247,-67],[266,-72],[278,-75.5],[322,-83.5],[378,-96.5],[391,-98],[412,-99]];const zAt=x=>{let i=axis.findIndex(p=>p[0]>=x);if(i<1)i=1;const [p,q]=[axis[i-1],axis[i]];return p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0])};
const ray=(e,p,w,g)=>{const dx=p[0]-e[0],dy=p[1]-e[1],dz=p[2]-e[2],l2=dx*dx+dz*dz;RAYS.push({e,dx,dy,dz,l2,l:Math.sqrt(l2),w,g})};let gi=0;
for(const h of D.sup){const n=h.p.length/3;const st=Math.max(1,Math.floor(n/260));const v=[];for(let i=0;i<n;i+=st)v.push([h.p[i*3],h.p[i*3+1],h.p[i*3+2]]);const cx=v.reduce((s,p)=>s+p[0],0)/v.length;for(const d of [-50,-20,20,50]){const x=cx+d,z=zAt(x);for(const p of v)ray([x,ground(x,z)+1.6,z],p,1/v.length/36,gi);gi++}}
for(const [x,z,y] of [[378,-96.5,9.8],[391,-98,9.6],[404,-98.6,9.4]])for(let t=-8;t<=8;t+=.8)for(const f of [.15,.5,.85]){const q=Math.abs(t)/9;ray([340.2,.7,-92.9],[x,y+ground(x,z)-.4*(1-q*q)-(1+3.4*q**1.7)*f,z+t],1/63/20,gi)}
const seen=(c,cover)=>{let w=0;const pts=Array.from({length:25},(_,i)=>pt(c,i/24));for(let ri=0;ri<RAYS.length;ri++){const r=RAYS[ri];if(cover&&cover[ri]===1)continue;const sd=q=>r.dx*(q[2]-r.e[2])-r.dz*(q[0]-r.e[0]);const s0=sd(c.a),s1=sd(c.b);let hitn=false;
 if(s0*s1<0){const k=s0/(s0-s1),q=pt(c,k),t=((q[0]-r.e[0])*r.dx+(q[2]-r.e[2])*r.dz)/r.l2;if(t>0&&t<1){const y=r.e[1]+r.dy*t-q[1];if(Math.abs(y)<.025)hitn=true;}}
 if(!hitn)for(const m of c.l){const t=((m[0]-r.e[0])*r.dx+(m[2]-r.e[2])*r.dz)/r.l2;if(t<=0||t>=1)continue;if(Math.abs(r.e[1]+r.dy*t-m[1])<.17&&Math.abs((m[0]-r.e[0])*r.dz-(m[2]-r.e[2])*r.dx)/r.l<.14){hitn=true;break}}
 if(hitn){w+=r.w;if(cover==='mark')r.c=(r.c??0)+1}}return w*100};
const cov=(cs)=>{const g=new Map();const mark=new Set();for(const c of cs)for(let ri=0;ri<RAYS.length;ri++){}for(const r of RAYS)r.c=0;for(const c of cs)seen(c,'mark');let tot=0,rods=0;for(const r of RAYS)if(r.c){g.set(r.g,(g.get(r.g)??0)+r.w*36*100);if(r.g<36)tot+=r.w*100;else rods+=r.w*2000}return {tot,rods,g}};
const today=D.today.filter(c=>c.on).map(c=>{const q={a:[c.a.x,c.a.y,c.a.z],b:[c.b.x,c.b.y,c.b.z],sag:c.sag,l:[]};if(c.lanterns){const n=Math.max(3,Math.floor(c.w/1.6));for(let i=1;i<n;i++){const p=pt(q,i/n);q.l.push([p[0],p[1]-.2,p[2]])}}return q});
const T0=cov(today);console.log('dziś',T0.tot.toFixed(2),'pręty',T0.rods.toFixed(1));const LAM=+process.argv[3]||25,N0=+process.argv[4]||500;
let fan=null;const X0=[246,256,266,276,286,296,304,313,323,333,346,357,369,384,402];const N=['#ffa410','#ff2470','#00d8f4','#ff3a26','#a04cff'];let nk=0;const miss=[];
for(const x of X0)for(let i=0;i<(x>300&&x<340?4:3);i++){const w={ax:x+(los()-.5)*3,ah:7+los()*2.4,bx:x+(i-1.2)*6.5+los()*2,bh:6+los()*3};const k=i===3?null:N[(nk*3+(i===2?1:0))%5];nk++;if(i===0)fan=null;
 const near=(L,cx,ch,r)=>L.map(q=>({q,c:Math.abs(q.x-cx)+Math.abs(q.h-ch)*.8})).filter(e=>e.c<r).sort((p,q)=>p.c-q.c);
 let a=near(A.N,w.ax,w.ah,4.5),b=near(A.S,w.bx,w.bh,5);if(a.length<20)a=near(A.N,w.ax,w.ah,12);if(b.length<20)b=near(A.S,w.bx,w.bh,13);if(fan){const a2=near(A.N,fan.ax,w.ah,4).filter(e=>Math.abs(e.q.x-fan.ax)<2.6);if(a2.length>5)a=a2;const lo=b.filter(e=>e.q.x>fan.bx+3);if(lo.length>5)b=lo;}const pairs=[];
 for(let t=0;t<N0*4&&pairs.length<N0;t++){const p=a[Math.floor(los()**1.5*a.length)],q=b[Math.floor(los()**1.5*b.length)];if(!p||!q)break;const c={a:[p.q.x,p.q.y,p.q.z],b:[q.q.x,q.q.y,q.q.z],na:p.q.n,nb:q.q.n,k,x,i};c.len=Math.hypot(...sub(c.a,c.b));if(c.len>34)continue;c.sag=.35+.035*c.len;c.l=k?lanterns(c):[];c.cost=p.c+q.c;c.o=seen(c);c.s=c.cost+LAM*c.o;pairs.push(c)}
 pairs.sort((p,q)=>p.s-q.s);let got=null;const wh={};for(const c of pairs){const e=ok(c);if(e){wh[e]=(wh[e]??0)+1;continue}got=c;break}
 if(got){placed.push(got);fan={ax:fan?.ax??got.a[0],bx:got.b[0]}}else miss.push(`${x}/${i} a${a.length} b${b.length} ${JSON.stringify(wh)}`)}
const T1=cov(placed);D.sup.forEach((h,j)=>{const m=T=>[0,1,2,3].map(d=>T.g.get(j*4+d)??0);const a=m(T0),b=m(T1);console.log(h.id,a.map((x,d)=>x.toFixed(1)+'->'+b[d].toFixed(1)).join(' | '),'średnio',((b.reduce((s,x)=>s+x,0)-a.reduce((s,x)=>s+x,0))/4).toFixed(1))});console.log('po',T1.tot.toFixed(2),'pręty',T1.rods.toFixed(1),'największy przyrost',Math.max(...[...T1.g].map(([g,v])=>v-(T0.g.get(g)??0))).toFixed(1));
const mil=D.bl;for(const c of placed)for(const e of [c.a,c.b]){const h=mil.filter(b=>b.landmark).flatMap(b=>b.walls.map(w=>Math.min(Math.hypot(w.a.x-e[0],w.a.z-e[2]),Math.hypot(w.b.x-e[0],w.b.z-e[2]))));if(Math.min(...h)<4)console.log('blisko zabytku',c.x,e.map(v=>v.toFixed(1)).join(),Math.min(...h).toFixed(1))}
console.log('kabli',placed.length,'lampionów',placed.reduce((s,c)=>s+c.l.length,0));console.log(miss.join('\n'));
for(const c of placed)console.log(c.x,c.i,c.k,'A',c.a.map(v=>v.toFixed(2)).join(','),'B',c.b.map(v=>v.toFixed(2)).join(','),'h',(c.a[1]-ground(c.a[0],c.a[2]-2)).toFixed(1),(c.b[1]-ground(c.b[0],c.b[2]+2)).toFixed(1),'len',c.len.toFixed(1),'o',c.o.toFixed(2),'cost',c.cost.toFixed(1),'n',c.l.length);
writeFileSync(S+`p3b3-lines-${process.argv[2]}-${process.argv[3]}.json`,JSON.stringify(placed.map(({a,b,k,x,l,sag})=>({a,b,k,x,l,sag}))));
