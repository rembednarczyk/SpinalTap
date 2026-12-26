// Zestaw części nadbudowy. S.L: 2 blisko, 1 telefon, 0 daleko.
import {hex,mix,mul} from './sklad.mjs';
const C=[.075,.072,.095];
export const ciemny=(c)=>mul(c,.55), jasny=(c)=>mul(c,1.35);
/** Ciemny dach pod nadbudową: połać od gzymsu do cokołu, dzieli światło ulicy od światła na górze. */
export const polac=(S,u0,u1,w0,w1,h,b0=u0,b1=u1)=>{S.cz('połać');const a=.12,D=[.13,.12,.165],wys=1.15,s=wys*.8,l=true,r=true;S.q([u0+a,0,w1],[u1-a,0,w1],[u1-s,h,w1-wys],[u0+s,h,w1-wys],D);S.q([b0+a,0,w0],[u0+a,0,w1],[u0+s,h,w1-wys],[b0+s,h,w0],D);S.q([u1-a,0,w1],[b1-a,0,w0],[b1-s,h,w0],[u1-s,h,w1-wys],D);S.q([u0+s,h,w1-wys],[u1-s,h,w1-wys],[b1-s,h,w0],[b0+s,h,w0],D);};const _p=(S,u0,u1,w0,w1,h,wys=1.15,l=true,r=true)=>{const a=.12,D=C;S.q([u0+a,0,w1],[u1-a,0,w1],[u1-wys*.8,h,w1-wys],[u0+wys*.8,h,w1-wys],D);if(l)S.q([u0+a,0,w0],[u0+a,0,w1],[u0+wys*.8,h,w1-wys],[u0+wys*.8,h,w0],D);if(r)S.q([u1-a,0,w1],[u1-a,0,w0],[u1-wys*.8,h,w0],[u1-wys*.8,h,w1-wys],D);S.q([u0+wys*.8,h,w1-wys],[u1-wys*.8,h,w1-wys],[u1-wys*.8,h,w0],[u0+wys*.8,h,w0],D);};
/** Ruszt: słupy w osiach frontu i podłużnica. */
export const ruszt=(S,us,w1,w0,v0,v1,col,{gr=.2,krzyz=false,luk=true}={})=>{S.cz('ruszt');for(const u of us){for(const w of S.L?[w1,w0]:[w1])S.box(u-gr/2,u+gr/2,v0,v1,w-gr/2,w+gr/2,col,'fblr');S.podpora(u,w0,w1,v1,'słup');}
 S.box(us[0],us.at(-1),v1-.24,v1,w1-.09,w1+.09,col,'fbd');
 if(luk&&S.L)for(let i=0;i+1<us.length;i++){const k=(us[i+1]-us[i]),r=Math.min(k/2,(v1-v0)*.7,1);for(const [u,s] of [[us[i]+gr/2,1],[us[i+1]-gr/2,-1]]){const n=S.L>1?3:1,l=[[u,v1-.24,w1]];for(let j=0;j<=n;j++){const f=j/n*Math.PI/2;l.push([u+s*r*(1-Math.sin(f)),v1-.24-r*(1-Math.cos(f)),w1]);}S.plyta2(s>0?l:l.reverse(),col);}}
 if(krzyz&&S.L>1)for(let i=0;i+1<us.length;i++){S.belka([us[i],v0,w0],[us[i+1],v1,w0],.09,.09,col);S.belka([us[i+1],v0,w0],[us[i],v1,w0],.09,.09,col);}};
/** Pomost z wysięgiem nad cofniętym frontem i wspornikami w osiach. zw: od jakiego lica wychodzą wsporniki. */
export const pomost=(S,u0,u1,w0,w1,v,col,{us=[],zw=null,gr=.2,porecz=true,akc=null}={})=>{S.cz('pomost');S.box(u0,u1,v-gr,v,w0,w1,col,S.L?'flrtd':'ft');S.warstwa(u0,u1,w0,w1,v-gr,v);
 if(zw!==null&&S.L){S.cz('wspornik');const r=w1-zw-.05,h=Math.min(1.1,r*1.15);us.forEach((u,i)=>{if(S.L<2&&i%2)return;const l=S.L>1?[[u,v-gr,zw],[u,v-gr-h,zw],[u,v-gr-h*.62,zw+r*.28],[u,v-gr-h*.26,zw+r*.66],[u,v-gr,zw+r]]:[[u,v-gr,zw],[u,v-gr-h,zw],[u,v-gr,zw+r]];S.plyta2(l,ciemny(col));S.podpora(u,zw,w1,v-gr,'wspornik');});}
 if(akc&&S.L)  {S.cz('listwa światła');S.q([u0,v-gr*.75,w1+.02],[u1,v-gr*.75,w1+.02],[u1,v-gr*.35,w1+.02],[u0,v-gr*.35,w1+.02],akc,{k:1,g:.8,licz:0});}
 if(porecz)balustrada(S,[[u0+.06,Math.max(w0,w1-3)],[u0+.06,w1-.06],[u1-.06,w1-.06],[u1-.06,Math.max(w0,w1-3)]],v,col);};
/** Balustrada: blisko słupki, dwie poręcze i skos w każdym polu; telefon pełny panel; daleko nic. */
export const balustrada=(S,pts,v,col,h=.95,krok=2.1,ton=null)=>{if(!S.L)return;S.cz('balustrada');for(let i=0;i+1<pts.length;i++){const [a,b]=[pts[i],pts[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(S.L<2){S.plyta2([[a[0],v,a[1]],[b[0],v,b[1]],[b[0],v+h*.9,b[1]],[a[0],v+h*.9,a[1]]],ciemny(col));continue;}
  const n=Math.max(1,Math.round(l/krok)),P=(t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];for(const y of [h,.16])S.belka([a[0],v+y,a[1]],[b[0],v+y,b[1]],.05,y===h?.07:.04,y===h&&ton?ton:col,y===h&&ton?{k:7,g:1}:{});
  for(let k=0;k<n;k++){const p=P(k/n),q=P((k+1)/n),m=P((k+.5)/n),z=(x,y,g=.045)=>{const dx=(b[0]-a[0])/l*g/2,dz=(b[1]-a[1])/l*g/2;S.plyta2([[x[0]-dx,v,x[1]-dz],[x[0]+dx,v,x[1]+dz],[x[0]+dx,v+h,x[1]+dz],[x[0]-dx,v+h,x[1]-dz]],col);};z(p,0,.08);z(P((k+.33)/n),0,.035);z(P((k+.67)/n),0,.035);}}};
/** Piętro z arkadą: łuk to dwa rogi z trójkątów nad prostokątem okna, więc okno zostaje w shaderze prostokątem. sw(i): 0 ciemne, 1 świeci. */
export const arkada=(S,u0,u1,w0,w1,v,h,m,M,{sw=()=>null,boki='lr',gzyms=true}={})=>{const sc=M.skora,st=M.stal,k=(u1-u0)/m;S.warstwa(u0,u1,w0,w1,v,v+h);
 S.cz('ściana');S.box(u0,u1,v,v+h,w0,w1,sc,S.L?'fbt':'ft');for(const b of boki)S.okna(b==='l'?[u0,w0]:[u1,w1],b==='l'?[u0,w1]:[u1,w0],v,v+h,sc,{bay:2.3,st:h,s:0});for(const b of 'lr')if(!boki.includes(b))S.box(u0,u1,v,v+h,w0,w1,sc,b);
 if(!S.L){for(let i=0;i<m;i++)if(sw(i))S.cz('łuk okna').q([u0+k*i+.25,v+.5,w1+.03],[u0+k*(i+1)-.25,v+.5,w1+.03],[u0+k*(i+1)-.25,v+h-.7,w1+.03],[u0+k*i+.25,v+h-.7,w1+.03],sw(i)[0],{k:1,g:sw(i)[1]});return;}
 for(let i=0;i<m;i++){const a=u0+k*i+.14,b=u0+k*(i+1)-.14,y0=v+.12,y1=v+h-.36,r=(b-a)/2,s=sw(i),w=w1+.03;S.cz('łuk okna');S.q([a,y0,w],[b,y0,w],[b,y1,w],[a,y1,w],s?wnetrze(s[0],y0,y1,s[2]??.45):odbicie(a,b,y0,y1),s?{k:1,g:s[1]}:{k:4});
  const n=S.L>1?3:1;for(const [u,z] of [[a,1],[b,-1]]){const l=[[u,y1,w+.03]];for(let j=0;j<=n;j++){const f=j/n*Math.PI/2;l.push([u+z*r*(1-Math.sin(f)),y1-r*(1-Math.cos(f)),w+.03]);}S.wach(z>0?l.reverse():l,sc);}
  if(S.L>1){S.q([a+r-.03,y0,w+.02],[a+r+.03,y0,w+.02],[a+r+.03,y1,w+.02],[a+r-.03,y1,w+.02],C);S.q([a,y1-r-.05,w+.02],[b,y1-r-.05,w+.02],[b,y1-r+.02,w+.02],[a,y1-r+.02,w+.02],C);}}
 if(S.L>1){S.cz('pilaster');for(let i=0;i<=m;i++)S.box(u0+k*i-.09,u0+k*i+.09,v,v+h-.3,w1,w1+.13,st,'flr');}
 if(gzyms){S.cz('gzyms');S.box(u0-.2,u1+.2,v+h-.3,v+h,w0,w1+.3,jasny(st),S.L>1?'flrtd':'ftd');if(S.L>1)S.box(u0-.1,u1+.1,v+h-.46,v+h-.3,w1,w1+.16,st,'flrd');}};
/** Oranżeria: ciemna łupina i szyby 3 cm przed nią; żebra to przerwy, więc nic nie kosztują. */
export const oranzeria=(S,u0,u1,w0,w1,v,sc,M,{pal,uklad=null,g=1,pol=.8,m=null}={})=>{S.warstwa(u0,u1,w0,w1,v);const R=(w1-w0)/2,wc=(w0+w1)/2,n=S.L>1?6:S.L?4:3,mm=m??Math.max(3,Math.round((u1-u0)/1.05)),q=S.L>1?mm:S.L?Math.ceil(mm/2):1;
 const pr=[[w1,0],[w1,sc]];for(let i=1;i<=n;i++){const f=i/n*Math.PI;pr.push([wc+Math.cos(f)*R,sc+Math.sin(f)*R*pol*1.25]);}pr.push([w0,0]);const D=ciemny(M.stal);
 S.cz('łupina');for(let i=0;i+1<pr.length;i++){const [a,b]=[pr[i],pr[i+1]];S.q([u0,v+a[1],a[0]],[u1,v+a[1],a[0]],[u1,v+b[1],b[0]],[u0,v+b[1],b[0]],D);}
 const cz=pr.slice(1).map(([w,y])=>[w,y]);for(const [u,z] of [[u1,1],[u0,-1]]){const l=pr.map(([w,y])=>[u,v+y,w]);S.wach(z<0?l:l.reverse(),D);}
 S.cz('szyby');const r=(i,j)=>((Math.sin(i*12.9898+j*78.233+u0*3.1)*43758.5453)%1+1)%1;const kon=S.L?pr.length-1:Math.min(4,pr.length-1);
 for(let i=0;i<kon;i++){const [a,b]=[pr[i],pr[i+1]],dw=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dw,dy),nw=dy/l*.03,ny=-dw/l*.03,e=Math.min(.07/l,.2);if(a[0]<wc-.2&&S.L<2)continue;
  for(let j=0;j<q;j++){const x0=u0+(u1-u0)*j/q+.04,x1=u0+(u1-u0)*(j+1)/q-.04,[c,e2]=uklad?uklad(i,j,q):[pal[Math.floor(r(i,j)*pal.length)],.7+.3*r(j,i+7)],P=(x,t)=>[x,v+a[1]+dy*t+ny,a[0]+dw*t+nw];S.q(P(x0,e),P(x1,e),P(x1,1-e),P(x0,1-e),i===0?wnetrze(c,v+a[1],v+b[1],.55):c,{k:1,g:g*e2*(i>2?.8:1),licz:0});}}
 S.swieci+=1; if(S.L){for(const [u,z] of [[u1,1],[u0,-1]]){const a=w0+.25,b=w1-.25,h=sc+R*pol*.75;const l=pr.map(([w,y])=>[u+z*.03,v+.15+y*.88,wc+(w-wc)*.86]);S.wach(z<0?l:l.reverse(),wnetrze(pal[2],v,v+sc+R,.4),{k:1,g:.6});}
  S.cz('kalenica');S.box(u0-.1,u1+.1,v+sc+R*pol*1.25-.04,v+sc+R*pol*1.25+.14,wc-.12,wc+.12,M.stal,'fblr');}};
/** Taras z pergolą, zielenią i sznurem lampek. */
export const taras=(S,u0,u1,w0,w1,v,h,M,{m=4,akc}={})=>{S.cz('pergola');const k=(u1-u0)/m;if(!S.L){S.box(u0,u1,v+h-.2,v+h,w0,w1,M.stal,'fblrt');return;}for(let i=0;i<=m;i++)for(const w of [w1-.12,w0+.12])S.box(u0+k*i-.06,u0+k*i+.06,v,v+h-.2,w-.06,w+.06,M.stal,'fblr');
 for(const w of [w1-.12,w0+.12])S.box(u0-.35,u1+.35,v+h-.32,v+h-.14,w-.06,w+.06,M.stal,'fbd');const n=S.L>1?Math.round((u1-u0)/.55):Math.round((u1-u0)/2);for(let i=0;i<=n;i++){const u=u0-.2+(u1-u0+.4)*i/n;S.box(u-.045,u+.045,v+h-.14,v+h,w0-.3,w1+.35,ciemny(M.stal),'lrf');}
 S.cz('zieleń');for(let i=0;i<m*2;i++){const u=u0+(i+.5)*k/2,d=.5+((i*37)%10)/10*.9;S.plyta2([[u-.45,v+h-.2,w1+.02],[u,v+h-.2-d,w1+.05],[u+.45,v+h-.2,w1+.02]],hex(i%3?'#2c5a3c':'#3a6b3a'));}for(const [a,b] of [[u0-.2,u0+1.4],[u1-1.4,u1+.2]])S.box(a,b,v,v+.7,w1-.1,w1+.35,hex('#2f5a3c'),'flrt');
 if(akc){S.cz('lampki');for(let i=0;i<m*2;i++){const u=u0+(i+.5)*k/2;S.box(u-.12,u+.12,v+h-.72-.14*(i%2),v+h-.44-.14*(i%2),w1-.32,w1-.08,akc,'flr',{k:1,licz:0,g:.9});}}};
/** Dachy: kopertowy albo dwuspadowy blaszany. */
export const dachDwuspad=(S,u0,u1,w0,w1,v,h,col,szcz)=>{S.cz('dach');const c=(w0+w1)/2,o=.3;S.q([u0-o,v,w1+o],[u1+o,v,w1+o],[u1+o,v+h,c],[u0-o,v+h,c],col);S.q([u1+o,v,w0-o],[u0-o,v,w0-o],[u0-o,v+h,c],[u1+o,v+h,c],col);S.tri([u1,v,w1],[u1,v,w0],[u1,v+h*.92,c],szcz);S.tri([u0,v,w0],[u0,v,w1],[u0,v+h*.92,c],szcz);};
/** Sprzęt: maszt z czerwonym światłem, zbiornik na nogach, reklama na stelażu, komin. */
export const maszt=(S,u,w,v,h)=>{S.cz('maszt');S.tag='maszt';S.box(u-.07,u+.07,v,v+h,w-.07,w+.07,C,'blr');S.q([u-.07,v,w+.07],[u+.07,v,w+.07],[u+.07,v+h,w+.07],[u-.07,v+h,w+.07],hex('#3c4866'),{k:7,g:.35});if(S.L>1){S.box(u-.13,u+.13,v+h,v+h+.24,w-.13,w+.13,[1,.16,.14],'fblrt',{k:1,licz:0});if(S.L>1)for(const [y,s] of [[.55,.8],[.72,.6],[.85,.4]])S.box(u-s,u+s,v+h*y,v+h*y+.05,w-.025,w+.025,C,'fb');}S.tag='';};
export const zbiornik=(S,u,w,v,r,h,col)=>{S.cz('zbiornik');S.tag='maszt';const n=S.L>1?10:S.L?7:5;if(S.L)for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])S.box(u+a*r*.62-.06,u+a*r*.62+.06,v,v+.9,w+b*r*.62-.06,w+b*r*.62+.06,C,'fblr');S.walec(u,w,v+.9,v+.9+h,r,r,n,col,{denko:false});S.walec(u,w,v+.9+h,v+1.35+h,r*1.05,0,n,ciemny(col));S.tag='';};
export const komin=(S,u,w,v0,v1,r,col)=>{S.cz('komin');S.walec(u,w,v0,v1,r,r,S.L>1?8:5,col);if(S.L>1)S.walec(u,w,v1-.5,v1-.3,r*1.25,r*1.25,8,ciemny(col));};
/** Cienka linia neonu na krawędzi piętra: 2 trójkąty. */
export const neon=(S,u0,u1,v,w,akc,g=.85)=>{if(!S.L)return;S.cz('listwa światła');S.q([u0,v,w],[u1,v,w],[u1,v+.07,w],[u0,v+.07,w],akc,{k:1,g,licz:0});};
export const reklama=(S,u0,u1,v0,v1,w,akc,nr,{stel=true,vd=null}={})=>{S.cz('reklama');S.box(u0-.12,u1+.12,v0-.12,v1+.12,w-.16,w,C,S.L?'fblrtd':'f');S.q([u0,v0,w+.05],[u1,v0,w+.05],[u1,v1,w+.05],[u0,v1,w+.05],akc,{k:5,s:nr,licz:0,uv:[[0,0],[1,0],[1,1],[0,1]]});if(stel&&S.L)for(const u of [u0+.4,u1-.4]){S.box(u-.06,u+.06,vd??v0-1,v1,w-.35,w-.2,C,'fblr');}};
export const CIEN=C;
const ogr=(x)=>Math.max(0,Math.min(1,x));
/** Światło wnętrza na szybie: jasno u góry przy lampie, ciemniej i bardziej rudo przy podłodze. Barwa na wierzchołek, 0 trójkątów. */
export const wnetrze=(c,v0,v1,dol=.45)=>(p)=>{const t=ogr((p[1]-v0)/(v1-v0));return mix(mul(mix(c,hex('#a8401c'),.3),dol),c,t);};
/** Ciemna szyba: ku górnemu rogowi odbija niebo. */
export const odbicie=(u0,u1,v0,v1)=>(p)=>mix([.03,.034,.055],[.5,.55,.78],ogr((p[1]-v0)/(v1-v0))*ogr((p[0]-u0)/(u1-u0+1e-6)));
