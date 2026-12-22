import {readFileSync} from 'node:fs'; import {Sklad} from './sklad.mjs'; import {DOMY,zbuduj} from './typy.mjs';
const D=Object.fromEntries(JSON.parse(readFileSync('../dziewiec.json')).map(x=>[x.id,x]));
const inR=(p,R)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const od=(p,R,blind)=>{let d=1e9;R.forEach((a,i)=>{const b=R[(i+1)%R.length],l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l));d=Math.min(d,Math.hypot(p[0]-a[0]-t*(b[0]-a[0]),p[1]-a[1]-t*(b[1]-a[1])));});return d;};
let suma=[0,0,0];const cz={};
for(const d of DOMY){const o=[];for(const L of [2,1,0]){const S=zbuduj(new Sklad(),d,D[d.id],L);o.push(S);suma[2-L]+=S.ile;for(const [k,n] of Object.entries(S.licz)){(cz[k]??=[0,0,0])[2-L]+=n;}}
 const S=o[0],dom=D[d.id],R=dom.ring.map(([x,z])=>[x,-z]);let poza=0,mx=0,hi=0,maxH=0;S.R=S.R;for(const [u,v,w,t] of S.wierzch){const q=S.p([u,v,w]);if(!t&&v>dom.rise+.05){hi++;maxH=Math.max(maxH,v);}if(!inR([q[0],q[2]],R)){const e=od([q[0],q[2]],R);mx=Math.max(mx,w>0&&u>-.4?0:e);if(w>.955||e>.96){poza++;(globalThis.zle??=new Set()).add(d.id+" "+[u,v,w].map(x=>x.toFixed(1)));}else if(w<=0&&e>.06)poza++;}}
 // podparcie: próbki rzutu warstwy poza warstwą niżej; podpora o tym samym spodzie (±0,4) w promieniu 1,75 m wzdłuż frontu
 let zl=0,pr=0;S.warstwy.forEach(([a,b,c,e,v],i)=>{for(let u=a+.1;u<b;u+=.4)for(let w=c+.1;w<e;w+=.4){pr++;if(v<=.6||S.warstwy.some(([A,B,X,Y,V,T],j)=>j!==i&&V<v+.05&&Math.abs(T-v)<.55&&u>=A&&u<=B&&w>=X&&w<=Y))continue;if(!S.podpory.some(([U,x,y,V])=>Math.abs(V-v)<.8&&Math.abs(U-u)<=(d.typ==='akwedukt'?3.2:2.2)&&w>=x-.5&&w<=y+.5))zl++;}});
 if(zl)console.log(S.podpory.length);console.log(d.id.padEnd(10),d.typ.padEnd(10),'tr. blisko/telefon/daleko',o.map(x=>x.ile).join('/'),'dziś',dom.tri+'/'+dom.far,'świeci',S.swieci,'pole',S.pole.toFixed(0),'poza obrysem',poza,mx.toFixed(2),'ponad rise',hi,maxH.toFixed(2),'bez podpory',zl+'/'+pr);}
globalThis.x=0;console.log('suma',suma);console.log(Object.entries(cz).sort((a,b)=>b[1][0]-a[1][0]).map(([k,v])=>k+' '+v.join('/')).join('; '));
console.log([...(globalThis.zle??[])].slice(0,12));
