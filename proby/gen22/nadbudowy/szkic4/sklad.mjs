// Sklad trójkątów: układ domu (u w prawo wzdłuż frontu, v w górę od dachu, w na ulicę). Czysty JS: node liczy, przeglądarka rysuje.
export const hex=(h)=>{const n=parseInt(h.slice(1,7),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
export const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t), mul=(a,k)=>a.map(x=>Math.min(1,x*k));
export const los=(s)=>{let a=s>>>0;return()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};};
export class Sklad{
 constructor(){this.pos=[];this.nor=[];this.col=[];this.aux=[];this.uvw=[];this.nad=[];this.nr=0;this.czesc='inne';this.licz={};this.swieci=0;this.pole=0;this.R=null;this.tag='';this.wierzch=[];this.warstwy=[];this.podpory=[];this.id=1;this.L=2;this.nosne=[];this.N=null;this.jasn=0;}
 rama(A,U,N,y){this.R={A,U,N,y};return this;}
 p([u,v,w]){const R=this.R;return R?[R.A[0]+R.U[0]*u+R.N[0]*w,R.y+v,R.A[1]+R.U[1]*u+R.N[1]*w]:[u,v,w];}
 cz(n){this.czesc=n;this.id++;this.N=null;return this;}
 // element nośny: osobna grupa trójkątów dla kontroli podparcia
 nos(n,f){this.czesc=n;this.id++;this.N={n,t:[]};this.nosne.push(this.N);f();this.N=null;return this;}
 nbox(n,...a){return this.nos(n,()=>this.box(...a));} nbelka(n,...a){return this.nos(n,()=>this.belka(...a));} nplyta(n,...a){return this.nos(n,()=>this.plyta2(...a));}
 // kind: 0 zwykły, 1 świeci, 2 ściana z oknami, 3 okna wieży
 tri(a,b,c,col,o={}){const P=[a,b,c].map(q=>o.w?q:this.p(q)),x=P[1].map((v,i)=>v-P[0][i]),y=P[2].map((v,i)=>v-P[0][i]);let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];const l=Math.hypot(...n);if(l<1e-7)return;n=n.map(v=>v/l);
  const uv=o.uv??[[0,0],[0,0],[0,0]];const W=[a,b,c],K=typeof col==='function'?W.map(q=>col(q)):[col,col,col],G=Array.isArray(o.g)?o.g:[o.g??1,o.g??1,o.g??1];P.forEach((q,i)=>{this.pos.push(...q);this.nor.push(...(o.n??n));this.col.push(...K[i]);this.aux.push(o.k??0,(this.id*0.137)%1,o.s??0,G[i]);this.uvw.push(uv[i][0],uv[i][1],o.bay??1,o.st??1);this.nad.push(this.nr??0);});
  this.licz[this.czesc]=(this.licz[this.czesc]??0)+1; if(!o.w&&this.N)this.N.t.push([a,b,c]);if(o.k===1&&!o.w){const s=Math.hypot(...[0,1,2].map(i=>{const j=(i+1)%3,k=(i+2)%3;return (b[j]-a[j])*(c[k]-a[k])-(b[k]-a[k])*(c[j]-a[j]);}))/2;this.jasn+=s*(G[0]+G[1]+G[2])/3*K.reduce((t,c)=>t+(c[0]*.3+c[1]*.59+c[2]*.11)/3,0);} if(!o.w&&this.R)for(const q of [a,b,c])this.wierzch.push([...q,this.tag]);}
 q(a,b,c,d,col,o={}){const u=o.uv;const g=Array.isArray(o.g)?o.g:null;this.tri(a,b,c,col,{...o,uv:u&&[u[0],u[1],u[2]],g:g?[g[0],g[1],g[2]]:o.g});this.tri(a,c,d,col,{...o,uv:u&&[u[0],u[2],u[3]],g:g?[g[0],g[2],g[3]]:o.g});if(o.k===1){this.swieci+=o.licz??1;const e=b.map((v,i)=>v-a[i]),f=d.map((v,i)=>v-a[i]);this.pole+=Math.hypot(...e)*Math.hypot(...f);}}
 wach(pts,col,o={}){for(let i=1;i+1<pts.length;i++)this.tri(pts[0],pts[i],pts[i+1],col,o);}
 plyta2(pts,col,o={}){this.wach(pts,col,o);this.wach([...pts].reverse(),col,o);}
 // ściany: f front, b tył, l lewa, r prawa, t góra, d dół
 box(u0,u1,v0,v1,w0,w1,col,s='fblrt',o={}){const Q=(...p)=>this.q(...p,col,o);
  if(s.includes('f'))Q([u0,v0,w1],[u1,v0,w1],[u1,v1,w1],[u0,v1,w1]);if(s.includes('b'))Q([u1,v0,w0],[u0,v0,w0],[u0,v1,w0],[u1,v1,w0]);
  if(s.includes('l'))Q([u0,v0,w0],[u0,v0,w1],[u0,v1,w1],[u0,v1,w0]);if(s.includes('r'))Q([u1,v0,w1],[u1,v0,w0],[u1,v1,w0],[u1,v1,w1]);
  if(s.includes('t'))Q([u0,v1,w1],[u1,v1,w1],[u1,v1,w0],[u0,v1,w0]);if(s.includes('d'))Q([u0,v0,w0],[u1,v0,w0],[u1,v0,w1],[u0,v0,w1]);}
 // belka od p do q o przekroju a×b, bez czół: 8 trójkątów
 belka(p,q,a,b,col,o={}){const d=q.map((x,i)=>x-p[i]),l=Math.hypot(...d),e=d.map(x=>x/l);let s=Math.abs(e[1])>.98?[1,0,0]:[e[2],0,-e[0]];const sl=Math.hypot(...s);s=s.map(x=>x/sl);const t=[e[1]*s[2]-e[2]*s[1],e[2]*s[0]-e[0]*s[2],e[0]*s[1]-e[1]*s[0]];
  const k=(P,i,j)=>P.map((x,m)=>x+s[m]*i*a/2+t[m]*j*b/2);const R=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const [x,y]=R[i],[x2,y2]=R[(i+1)%4];this.q(k(p,x,y),k(p,x2,y2),k(q,x2,y2),k(q,x,y),col,o);}}
 walec(u,w,v0,v1,r0,r1,n,col,{denko=true,o={},faza=0}={}){const K=(r,v,i)=>{const a=faza+i/n*Math.PI*2;return [u+Math.cos(a)*r,v,w-Math.sin(a)*r];};for(let i=0;i<n;i++){if(r1<.01)this.tri(K(r0,v0,i),K(r0,v0,i+1),[u,v1,w],col,o);else if(r0<.01)this.tri([u,v0,w],K(r1,v1,i+1),K(r1,v1,i),col,o);else this.q(K(r0,v0,i),K(r0,v0,i+1),K(r1,v1,i+1),K(r1,v1,i),col,o);}
  if(denko&&r1>=.01)this.wach(Array.from({length:n},(_,i)=>K(r1,v1,i)),col,o);}
 // ściana z oknami malowanymi przez shader elewacji
 okna(a,b,v0,v1,col,{bay=2.4,st=3,s=.3,g=.3,k=2,w=true}={}){const A=[a[0],v0,a[1]],B=[b[0],v0,b[1]],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(len/bay));const by=len/n;this.q(A,B,[B[0],v1,B[2]],[A[0],v1,A[2]],col,{k:w?k:0,s,g,bay:by,st,uv:[[0,0],[len,0],[len,v1-v0],[0,v1-v0]]});}
 warstwa(u0,u1,w0,w1,v,gora=v){this.warstwy.push([u0,u1,w0,w1,v,gora]);} podpora(u,w0,w1,v,typ){this.podpory.push([u,w0,w1,v,typ]);}
 get ile(){return this.pos.length/9;}
}
