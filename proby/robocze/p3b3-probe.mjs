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

const h={};for(const q of A.S){const k=Math.floor(q.x);h[k]=(h[k]??0)+1}console.log(JSON.stringify(h));
const O=JSON.parse(readFileSync(S+'p3b3-chosen.json'));
const LL=[ [332.24,5.64,-71.91,348.16,5.86,-99.72] ];
const isMe=(c)=>Math.abs(c.a[0]-332.24)<.02&&Math.abs(c.b[0]-348.16)<.02;console.log('mam',O.filter(isMe).length,O.length);
for(const c of O){if(isMe(c))continue;const n=Math.ceil(Math.hypot(...sub(c.a,c.b))/.12);c.pts=Array.from({length:n+1},(_,i)=>pt(c,i/n));c.l=c.k?lanterns(c):[];placed.push(c)}
const why2={};const good=[];for(const a of A.N){if(a.x<330||a.x>335)continue;for(const b of A.S){if(b.x<343||b.x>345||Math.abs(a.x-332.24)>1.6)continue;const c={a:[a.x,a.y,a.z],b:[b.x,b.y,b.z],na:a.n,nb:b.n,k:'#00d8f4'};c.len=Math.hypot(...sub(c.a,c.b));c.sag=.35+.035*c.len;const e=ok(c);if(e){const k=e;why2[k]=(why2[k]??0)+1;continue}good.push([a.x,a.y,a.z,b.x,b.y,b.z,c.l.length].map(v=>+v.toFixed(2)))}}
console.log(good.length,JSON.stringify(good.sort((p,q)=>Math.abs(p[0]-332.24)+p[3]-Math.abs(q[0]-332.24)-q[3]).slice(0,40)),JSON.stringify(why2));
