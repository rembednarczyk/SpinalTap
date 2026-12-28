// Prosta siatka w układzie frontu: u wzdłuż (od lewej patrzącego), y świata, w ku ulicy. Bez Babylona.
export const v={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 len:(a)=>Math.hypot(...a),n:(a)=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)};
export const hex=(h)=>[1,3,5].map((i)=>parseInt(h.slice(i,i+2),16)/255);
export const FRONT={
 koi:{a:[325.8,-94.4],al:[-21.3,.8],roof:12.2},
 klinika:{a:[317.7,-72.7],al:[9.3,.5],roof:13.3}};
export class Siatka{
 constructor(front){const f=FRONT[front],l=Math.hypot(...f.al);this.f=f;this.al=f.al.map((x)=>x/l);
  // out: prostopadle do frontu, ku ulicy
  const o=front==='koi'?[-this.al[1],this.al[0]].map((x)=>-x):[this.al[1],-this.al[0]];this.out=o;
  this.d={p:[],n:[],c:[],i:[]};this.t=0;this.swiatlo=0;this.czesci={};this.cz='';this.pudlo=[[1e9,1e9,1e9],[-1e9,-1e9,-1e9]];}
 czesc(n){this.cz=n;return this}
 swiat([u,y,w]){const{f,al,out}=this;return[f.a[0]+al[0]*u+out[0]*w,y,f.a[1]+al[1]*u+out[1]*w]}
 kier([u,y,w]){const{al,out}=this;return[al[0]*u+out[0]*w,y,al[1]*u+out[1]*w]}
 // wielokąt wypukły; hint: kierunek, w który ma patrzeć (albo null = z kolejności, normalna z układu u,y,w); lit: siła światła
 wiel(pts,kol,{hint=null,lit=0,dwie=false,alfa=null,licz=true}={}){
  let n=[0,0,0];for(let i=1;i+1<pts.length;i++)n=v.add(n,v.cross(v.sub(pts[i],pts[0]),v.sub(pts[i+1],pts[0])));const pole=v.len(n)/2;if(pole<1e-7)return;n=v.n(n);
  if(hint&&v.dot(n,hint)<0)n=n.map((x)=>-x);
  const raz=(n)=>{const b=this.d.p.length/3,N=this.kier(n);const W=pts.map((p)=>this.swiat(p));W.forEach((p,i)=>{this.d.p.push(...p);this.d.n.push(...N);const c=typeof kol==='function'?kol(pts[i],i):kol;const k=lit||1;this.d.c.push(c[0]*k,c[1]*k,c[2]*k,alfa??(lit?0:.83));for(let j=0;j<3;j++){this.pudlo[0][j]=Math.min(this.pudlo[0][j],pts[i][j]);this.pudlo[1][j]=Math.max(this.pudlo[1][j],pts[i][j]);}});
   const cr=v.cross(v.sub(W[1],W[0]),v.sub(W[2],W[0]));for(let i=1;i+1<pts.length;i++){const e=v.cross(v.sub(W[i],W[0]),v.sub(W[i+1],W[0]));v.dot(e,N)>0?this.d.i.push(b,b+i+1,b+i):this.d.i.push(b,b+i,b+i+1);this.t++;this.czesci[this.cz]=(this.czesci[this.cz]??0)+1;}};
  raz(n);if(dwie)raz(n.map((x)=>-x));
  if(lit&&licz)this.swiatlo+=pole*Math.max(...(typeof kol==='function'?kol(pts[0],0):kol))*lit*(dwie?1:.5)*0+ (this._rura?0:pole);}
 rura(os,r,kol,{b=3,lit=0,licz=true}={}){ // os: punkty; r liczba albo funkcja; bez równoległego przeniesienia skoków
  const R=typeof r==='function'?r:()=>r,n=os.length;let up=[0,0,1];const pier=os.map((p,i)=>{const t=v.n(v.sub(os[Math.min(n-1,i+1)],os[Math.max(0,i-1)]));let s=v.cross(t,up);if(v.len(s)<.1)s=v.cross(t,[1,0,0]);s=v.n(s);const q=v.n(v.cross(s,t));return Array.from({length:b},(_,k)=>{const a=k/b*Math.PI*2+Math.PI/2;return v.add(v.add(p,s,Math.cos(a)*R(i/(n-1))),q,Math.sin(a)*R(i/(n-1)))})});
  this._rura=true;for(let i=0;i+1<n;i++){const c=v.mix(os[i],os[i+1],.5);for(let k=0;k<b;k++){const q=[pier[i][k],pier[i][(k+1)%b],pier[i+1][(k+1)%b],pier[i+1][k]];const m=q.reduce((a,p)=>v.add(a,p,.25),[0,0,0]);this.wiel(q,kol,{hint:v.sub(m,c),lit});}
   if(lit&&licz)this.swiatlo+=v.len(v.sub(os[i+1],os[i]))*(R(i/(n-1))+R((i+1)/(n-1)));}this._rura=false;}
 pud(u0,u1,y0,y1,w0,w1,kol,{lit=0,sc='fblrtd'}={}){const F={f:[[u0,y0,w1],[u1,y0,w1],[u1,y1,w1],[u0,y1,w1],[0,0,1]],b:[[u0,y0,w0],[u1,y0,w0],[u1,y1,w0],[u0,y1,w0],[0,0,-1]],l:[[u0,y0,w0],[u0,y0,w1],[u0,y1,w1],[u0,y1,w0],[-1,0,0]],r:[[u1,y0,w0],[u1,y0,w1],[u1,y1,w1],[u1,y1,w0],[1,0,0]],t:[[u0,y1,w0],[u1,y1,w0],[u1,y1,w1],[u0,y1,w1],[0,1,0]],d:[[u0,y0,w0],[u1,y0,w0],[u1,y0,w1],[u0,y0,w1],[0,-1,0]]};for(const s of sc)this.wiel(F[s].slice(0,4),kol,{hint:F[s][4],lit});}
 // dowolny wielokąt prosty (niewypukły) w płaszczyźnie w=const: triangulacja uszami
 plaski(pts,w,kol,{lit=0,dwie=false}={}){const P=pts.map((p)=>[p[0],p[1]]);let A=0;for(let i=0;i<P.length;i++){const[a,b]=[P[i],P[(i+1)%P.length]];A+=a[0]*b[1]-b[0]*a[1];}if(A<0)P.reverse();const V=P.map((_,i)=>i);const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let g=0;const W=(p)=>[p[0],p[1],typeof w==='function'?w(p[0],p[1]):w];
  while(V.length>2&&g++<5000){let ok=false;for(let i=0;i<V.length;i++){const[a,b,c]=[P[V[(i+V.length-1)%V.length]],P[V[i]],P[V[(i+1)%V.length]]];const s=cr(a,b,c);if(s<=1e-9){if(Math.abs(s)<=1e-9){V.splice(i,1);ok=true;break;}continue;}if(V.some((k)=>{const p=P[k];if(p===a||p===b||p===c)return false;return cr(a,b,p)>=0&&cr(b,c,p)>=0&&cr(c,a,p)>=0;}))continue;this.wiel([W(a),W(b),W(c)],kol,{hint:[0,0,1],lit,dwie});V.splice(i,1);ok=true;break;}if(!ok)break;}}
}
export const splajn=(p,n,zam=false)=>{const o=[],N=p.length,g=(i)=>zam?p[(i+N)%N]:p[Math.max(0,Math.min(N-1,i))];for(let i=0;i<(zam?N:N-1);i++){const[a,b,c,d]=[g(i-1),g(i),g(i+1),g(i+2)];for(let j=0;j<n;j++){const t=j/n;o.push(b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)));}}if(!zam)o.push(p[N-1]);return o;};
