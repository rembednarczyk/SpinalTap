import { Siatka, v, hex, splajn } from './siatka.mjs';
const T=hex('#0c0a14');
const F={plaszcz:'#2f6f86',plaszczC:'#1c3f5c',podsz:'#d8325c',podszC:'#8c1f48',kitel:'#f3ecdf',kitelC:'#a8a0c4',spodnie:'#2a2a44',buty:'#15131f',skora:'#f0c4a0',skoraC:'#c2807a',wlos:'#b64c26',wlosC:'#6f2a24',golf:'#23314a',rek:'#63e6c4',rekC:'#2f8f8c',met:'#7d88a6',usta:'#b03a4c',pas:'#3a3148',zlo:'#ffb35c'};
const S=(p,n=4)=>splajn(p,n,true);
const L=(p)=>p; // kanciaste
const ob=(p,x,y,a)=>p.map(([X,Y])=>[x+(X-x)*Math.cos(a)-(Y-y)*Math.sin(a),y+(X-x)*Math.sin(a)+(Y-y)*Math.cos(a)]);
const kolo=(x,y,r,n=10,ry=r,a=0)=>ob(Array.from({length:n},(_,i)=>[x+Math.cos(i/n*6.2832)*r,y+Math.sin(i/n*6.2832)*ry]),x,y,a);
const kresk=(os,g)=>{const n=os.length,l=[],r=[];for(let i=0;i<n;i++){const a=os[Math.max(0,i-1)],b=os[Math.min(n-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=(typeof g==='function'?g(i/(n-1)):g)/2,N=[-(b[1]-a[1])/d*w,(b[0]-a[0])/d*w];l.push([os[i][0]+N[0],os[i][1]+N[1]]);r.push([os[i][0]-N[0],os[i][1]-N[1]]);}return[...l,...r.reverse()]};
/** Rysunek postaci: warstwy od tyłu; z: jak daleko przed tłem (m); obrys: gruba czarna kreska. Stopy w (0,0), wzrost 3,6. */
export const rysunek=()=>{const w=[];const d=(z,kol,pts,o={})=>w.push({z,kol:o.kol??hex(F[kol]??kol),pts,obrys:o.obrys??.026,lit:o.lit??0,linia:o.linia,n:kol});
 // płaszcz narzucony na ramiona
 d(.05,'plaszcz',S([[-.24,2.98],[-.56,2.86],[-.72,2.55],[-.78,1.9],[-.84,1.15],[-.93,.36],[-.62,.22],[-.3,.30],[.3,.30],[.64,.22],[.95,.38],[.85,1.2],[.78,1.95],[.72,2.55],[.56,2.86],[.24,2.98]],3));
 d(.06,'plaszczC',L([[.93,.40],[.84,1.2],[.77,1.95],[.71,2.52],[.60,2.6],[.62,1.9],[.60,1.1],[.66,.28]]),{obrys:0});
 d(.06,'plaszczC',L([[-.64,.26],[-.60,1.0],[-.66,1.7],[-.70,1.1],[-.76,.30]]),{obrys:0});
 d(.07,'podsz',L([[-.2,2.92],[-.46,2.6],[-.53,1.8],[-.55,1.0],[-.60,.33],[.60,.33],[.55,1.0],[.53,1.8],[.46,2.6],[.2,2.92]]),{obrys:.018});
 d(.08,'podszC',L([[-.42,.33],[-.40,1.1],[.42,1.1],[.42,.33]]),{obrys:0});
 // nogi
 d(.11,'spodnie',L([[-.25,1.1],[-.03,1.1],[-.06,.55],[-.07,.16],[-.24,.16],[-.26,.6]]));d(.11,'spodnie',L([[.03,1.1],[.27,1.1],[.29,.6],[.27,.16],[.10,.16],[.08,.55]]));
 d(.13,'buty',L([[-.28,.0],[-.03,.0],[-.05,.30],[-.25,.30]]),{obrys:.014});d(.13,'buty',L([[.08,.0],[.34,.0],[.29,.30],[.09,.30]]),{obrys:.014});
 // kitel
 d(.16,'kitel',S([[-.18,2.93],[-.40,2.82],[-.45,2.4],[-.35,1.98],[-.44,1.4],[-.50,.80],[-.12,.74],[0,.84],[.13,.74],[.50,.80],[.45,1.4],[.35,1.98],[.45,2.4],[.40,2.82],[.18,2.93]],2));
 d(.17,'kitelC',L([[.47,.84],[.42,1.4],[.32,1.92],[.41,2.4],[.33,2.62],[.24,2.2],[.20,1.86],[.24,1.4],[.19,.80]]),{obrys:0});
 d(.17,'kitelC',L([[-.30,.80],[-.24,1.35],[-.22,1.82],[-.17,1.35],[-.18,.79]]),{obrys:0});
 d(.175,'golf',L([[-.13,2.98],[0,2.36],[.13,2.98]]),{obrys:.016});
 d(.18,'kitel',L([[-.14,2.98],[-.29,2.86],[-.25,2.62],[-.19,2.62],[0,2.30],[-.02,2.42]]),{obrys:.016});d(.18,'kitelC',L([[.14,2.98],[.29,2.86],[.25,2.62],[.19,2.62],[0,2.30],[.02,2.42]]),{obrys:.016});
 d(.185,'tusz',kresk([[0,2.30],[.01,1.9],[0,.84]],.022),{kol:T,obrys:0});
 d(.19,'pas',L([[-.36,1.90],[.36,1.90],[.37,2.02],[-.37,2.02]]),{obrys:.014});d(.20,'zlo',L([[-.07,1.90],[.07,1.90],[.07,2.02],[-.07,2.02]]),{obrys:.012});
 for(const x of [-.30,.14])d(.19,'kitel',L([[x,1.44],[x+.17,1.44],[x+.17,1.66],[x,1.66]]),{obrys:.014});
 for(const [x,h] of [[-.26,.15],[-.20,.20],[-.155,.12]])d(.195,'met',L([[x-.012,1.62],[x+.012,1.62],[x+.012,1.66+h],[x-.012,1.66+h]]),{obrys:.009});
 // ręka ze szpulą (lewa strona obrazu)
 d(.22,'kitel',S([[-.42,2.84],[-.58,2.62],[-.66,2.28],[-.58,2.12],[-.42,2.18],[-.36,2.45],[-.32,2.72]],3));d(.225,'kitelC',L([[-.44,2.22],[-.57,2.14],[-.64,2.26],[-.60,2.44],[-.50,2.40],[-.40,2.44]]),{obrys:0});
 d(.26,'kitel',S([[-.64,2.26],[-.60,2.08],[-.40,2.08],[-.20,2.14],[-.18,2.32],[-.40,2.32]],3));d(.265,'kitelC',L([[-.58,2.10],[-.40,2.10],[-.20,2.16],[-.19,2.20],[-.40,2.17],[-.60,2.17]]),{obrys:0});
 d(.29,'podsz',L([[-.11,2.12],[.09,2.12],[.09,2.38],[-.11,2.38]]),{obrys:.018});d(.295,'met',L([[-.14,2.36],[.12,2.36],[.12,2.41],[-.14,2.41]]),{obrys:.012});d(.295,'met',L([[-.14,2.09],[.12,2.09],[.12,2.14],[-.14,2.14]]),{obrys:.012});
 d(.31,'rek',S([[-.22,2.14],[-.20,2.33],[-.08,2.35],[.02,2.31],[.04,2.26],[-.02,2.23],[.03,2.19],[-.03,2.15],[-.10,2.12]],2),{obrys:.018});d(.315,'tusz',kresk([[-.09,2.27],[.0,2.27]],.012),{kol:T,obrys:0});d(.315,'tusz',kresk([[-.09,2.21],[0,2.21]],.012),{kol:T,obrys:0});
 // ręka z igłą (prawa strona obrazu)
 d(.22,'kitel',S([[.42,2.84],[.60,2.60],[.70,2.26],[.62,2.12],[.48,2.18],[.38,2.45],[.32,2.72]],3));d(.225,'kitelC',L([[.60,2.56],[.69,2.26],[.62,2.14],[.50,2.19],[.42,2.40],[.52,2.36]]),{obrys:0});
 d(.26,'kitel',S([[.58,2.12],[.72,2.18],[.70,2.42],[.64,2.72],[.48,2.72],[.48,2.42]],3));d(.265,'kitelC',L([[.60,2.14],[.70,2.20],[.69,2.42],[.63,2.70],[.58,2.70],[.61,2.40]]),{obrys:0});
 d(.31,'rek',S([[.48,2.70],[.64,2.70],[.67,2.84],[.61,2.95],[.52,3.02],[.45,3.00],[.50,2.90],[.46,2.86],[.42,2.92],[.39,2.88],[.44,2.78]],2),{obrys:.018});d(.315,'tusz',kresk([[.53,2.90],[.61,2.86]],.012),{kol:T,obrys:0});d(.315,'tusz',kresk([[.54,2.84],[.62,2.79]],.012),{kol:T,obrys:0});
 // szyja, głowa lekko pochylona do igły
 const P=[0,3.0],a=-.10,g=(p)=>ob(p,...P,a);
 d(.12,'wlosC',g(S([[-.25,3.04],[-.275,3.28],[-.23,3.50],[0,3.61],[.23,3.50],[.275,3.28],[.25,3.04],[.12,2.98],[-.12,2.98]],3)));
 d(.20,'skoraC',L([[-.10,2.86],[.10,2.86],[.10,3.1],[-.10,3.1]]),{obrys:.014});d(.205,'golf',L([[-.13,2.84],[.13,2.84],[.12,2.97],[-.12,2.97]]),{obrys:.016});
 d(.25,'skora',g(S([[0,2.93],[-.11,2.98],[-.185,3.10],[-.20,3.28],[-.17,3.46],[0,3.52],[.17,3.46],[.20,3.28],[.185,3.10],[.11,2.98]],2)));
 d(.255,'skoraC',g(L([[.02,2.95],[.105,2.99],[.18,3.11],[.195,3.28],[.18,3.42],[.12,3.42],[.12,3.2],[.05,3.06]])),{obrys:0});
 for(const s of [-1,1]){d(.262,'tusz',g(kresk([[s*.045,3.235],[s*.085,3.212],[s*.135,3.225],[s*.16,3.245]],(q)=>.030)),{kol:T,obrys:0});d(.262,'tusz',g(kresk([[s*.04,3.315],[s*.10,3.335],[s*.155,3.315]],.022)),{kol:hex(F.wlosC),obrys:0});}
 d(.262,'skoraC',g(L([[.0,3.22],[.035,3.12],[-.015,3.115]])),{obrys:0});d(.262,'usta',g(L([[-.055,3.045],[0,3.06],[.055,3.045],[.0,3.022]])),{obrys:0});
 d(.28,'wlos',g(S([[-.22,3.06],[-.25,3.30],[-.21,3.52],[-.02,3.615],[.19,3.55],[.26,3.32],[.235,3.05],[.17,3.10],[.18,3.30],[.08,3.40],[-.06,3.36],[-.155,3.31],[-.17,3.12]],2)),{obrys:.02});
 d(.285,'wlosC',g(L([[.235,3.10],[.25,3.32],[.19,3.52],[.13,3.50],[.19,3.32],[.185,3.12]])),{obrys:0});
 // lupa chirurgiczna podniesiona na czoło
 d(.30,'pas',g(L([[-.24,3.43],[.25,3.43],[.245,3.50],[-.235,3.50]])),{obrys:.012});for(const x of [-.075,.085]){d(.34,'pas',g(kolo(x,3.465,.072,9)),{obrys:.012});d(.35,'rek',g(kolo(x,3.465,.045,8)),{obrys:0,lit:.9});}
 // zakrzywiona igła
 const ig=Array.from({length:9},(_,i)=>{const q=3.55-i/8*3.5;return[.70+Math.cos(q)*.17,3.10+Math.sin(q)*.19]});d(.36,'igla',kresk(ig,(q)=>.05-.034*q),{kol:hex('#eafff8'),obrys:.012,lit:1.2});
 return{w,oczko:ig[0]};};
const posz=(p,e)=>{const n=p.length;let A=0;for(let i=0;i<n;i++){const[a,b]=[p[i],p[(i+1)%n]];A+=a[0]*b[1]-b[0]*a[1];}const z=A>0?1:-1;return p.map((q,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n];const n1=[(q[1]-a[1]),-(q[0]-a[0])],n2=[(b[1]-q[1]),-(b[0]-q[0])];const l1=Math.hypot(...n1)||1,l2=Math.hypot(...n2)||1;let m=[n1[0]/l1+n2[0]/l2,n1[1]/l1+n2[1]/l2];const l=Math.hypot(...m)||1;const c=Math.max(.55,l/2);return[q[0]+z*m[0]/l*e/c,q[1]+z*m[1]/l*e/c]})};
const MIETA=hex('#57f0c0'),NIC=hex('#ff3d6e'),STAL=hex('#4a5a66');
const nicOs=(o,CU,y0,k)=>splajn([[CU+o[0]*k,y0+o[1]*k],[CU+.80,y0+2.6*k],[CU+.95,y0+1.7*k],[CU+.66,y0+1.0*k],[CU-.2,y0+1.55*k],[CU-.55,y0+1.2*k],[CU-.9,y0+.65*k]],4);
/** Szew na murze: krótkie ściegi neonu w poprzek pęknięcia, pod kapliczką. */
const szew=(s,pocz,pk,lit=1.2)=>{s.czesc('szew');const os=splajn(pk,3);for(let i=0;i+1<os.length;i++)s.wiel(kresk([os[i],os[i+1]],.05).map((p)=>[p[0],p[1],.025]),T,{hint:[0,0,1]});for(let i=1;i<os.length;i+=1){const a=os[i-1],b=os[i],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/d,(b[0]-a[0])/d],q=.17;s.rura([[m[0]-n[0]*q-.03,m[1]-n[1]*q,.05],[m[0]+n[0]*q+.03,m[1]+n[1]*q,.05]],.02,NIC,{lit});}};
export const relief=(noc=true,J=noc?1:1.4)=>{const s=new Siatka('klinika'),CU=8.0,Y=6.85,k=1.15,yS=Y+.36;const kol=(c,q=1)=>c.map((x)=>x*q*J);const mur=noc?{lit:.62}:{};const l0=noc?.62:1;
 // skrzynia: tło, boki, łuk
 const R=1.0,H=3.72*k+.10,luk=(r,d=0)=>[[-r,0],[r,0],[r,H-R+.0],...Array.from({length:9},(_,i)=>{const a=(i+1)/10*Math.PI;return[Math.cos(a)*r,H-R+Math.sin(a)*r]}),[-r,H-R]];
 s.czesc('skrzynia');const we=luk(R),wy=luk(R+.13);const D=.48;const wsp=(p,w)=>[CU+p[0],yS+p[1],w];
 for(let i=0;i<we.length;i++){}
 {const pts=we.map((p)=>wsp(p,.14));const c=[CU,yS+1.6,.14];for(let i=0;i<pts.length;i++){const gora=(pts[i][1]+pts[(i+1)%pts.length][1])/2>yS+2.2;s.wiel([c,pts[i],pts[(i+1)%pts.length]],hex(gora?'#1b2348':'#151a36').map((x)=>x*(noc?1.5:1)),{hint:[0,0,1],lit:noc?1:0,licz:false});}}
 for(let i=1;i<we.length;i++){const j=(i+1)%we.length;const m=[-(we[i][0]+we[j][0])/2,(i===0?1:-.0)-(we[i][1]>H-R-.01?1:0),0];s.wiel([wsp(we[i],.03),wsp(we[j],.03),wsp(we[j],D),wsp(we[i],D)],kol(STAL,.7),{hint:m});s.wiel([wsp(wy[i],0),wsp(wy[j],0),wsp(wy[j],D),wsp(wy[i],D)],kol(STAL,noc?1.6:1),{hint:[-m[0],-m[1],0]});s.wiel([wsp(we[i],D),wsp(we[j],D),wsp(wy[j],D),wsp(wy[i],D)],kol(STAL,noc?2.2:1.2),{hint:[0,0,1]});}
 s.pud(CU-1.16,CU+1.16,yS-.12,yS,0,.62,kol(STAL,noc?2.2:1.2),{sc:'flrtd'});s.pud(CU-.98,CU+.98,Y,yS-.12,0,.42,kol(STAL,noc?1.3:.8),{sc:'flrd'});
 s.czesc('neon ramy');s.rura([...we.slice(1),we[0]].map((p)=>wsp([p[0]*1.065,p[1]*1.012],D+.03)),.022,MIETA,{lit:1.25});
 // lampa operacyjna na wysięgniku: światło dla rąk, zamiast aureoli
 s.czesc('lampa');const lx=CU-.46,ly=yS+H-.52;s.rura([[CU,yS+H-.02,.2],[CU-.12,yS+H-.24,.36],[lx,ly+.06,.44]],.022,kol(STAL,2),{b:3});{const el=(r,e)=>Array.from({length:10},(_,i)=>{const a=i/10*6.283;return[lx+Math.cos(a)*r,ly+Math.sin(a)*r*.52+Math.cos(a)*r*.18,.46+e]});s.plaski(el(.33,0),.45,T);s.plaski(el(.29,0),.46,kol(hex('#8b94ac'),noc?1:1),{lit:noc?.6:0,licz:false});for(let i=0;i<5;i++){const a=i/5*6.283+.3;const c=[lx+Math.cos(a)*.17,ly+Math.sin(a)*.17*.52+Math.cos(a)*.17*.18];s.plaski(kolo(c[0],c[1],.062,6,.042),.475,hex('#fff3d0'),{lit:1.3});}}
 // postać
 s.czesc('postać');const{w,oczko}=rysunek();for(const q of w){const p=q.pts.map(([x,y])=>[CU+x*k*.87,yS+.02+y*k]);const z=.15+q.z*1.15;if(q.obrys){s.czesc('kreska');s.plaski(posz(p,q.obrys*k),z-.012,T);s.czesc('postać');}s.plaski(p,z,q.lit?q.kol:kol(q.kol,1),q.lit?{lit:q.lit}:{lit:noc?l0:0});if(!q.lit&&noc)s.swiatlo-=pole(p);}
 s.czesc('nić');s.rura(nicOs(oczko,CU,yS,k).map((p,i,a)=>[p[0],p[1],.53+.04*Math.sin(i)]),.016,NIC,{lit:1.25});
 // nić schodzi na mur i zszywa pęknięcie tynku
 s.rura(splajn([[CU-.9,yS+.65*k,.55],[CU-1.2,yS+.2,.40],[CU-1.3,yS-.5,.06],[CU-1.05,yS-.85,.05]],3),.016,NIC,{lit:1.25});
 return s;};
const pole=(p)=>{let A=0;for(let i=0;i<p.length;i++){const[a,b]=[p[i],p[(i+1)%p.length]];A+=a[0]*b[1]-b[0]*a[1];}return Math.abs(A)/2};
export const holo=()=>{const s=new Siatka('klinika'),r=new Siatka('klinika'),CU=8.0,Y=6.95,k=1.2;const{w,oczko}=rysunek();let pol=0;
 s.czesc('obraz');const M={plaszcz:[.10,.55,.62],plaszczC:[.05,.32,.45],podsz:[.95,.18,.42],podszC:[.5,.08,.25],kitel:[.62,1.0,.92],kitelC:[.22,.55,.62],spodnie:[.06,.20,.30],buty:[.08,.3,.4],skora:[1.0,.80,.66],skoraC:[.88,.58,.50],wlos:[1.0,.42,.18],wlosC:[.5,.2,.12],golf:[.08,.24,.36],rek:[.35,1.0,.78],rekC:[.2,.5,.4],met:[.6,.75,.9],usta:[1,.25,.35],pas:[.15,.25,.35],zlo:[1,.7,.3],igla:[1,1,1],tusz:[.05,.14,.2]};
 // jak na ekranie: każda warstwa zakrywa poprzednią, więc liczy się tylko górna; robi to shader (kolejność w siatce)
 for(const q of w){const p=q.pts.map(([x,y])=>[CU+x*k,Y+y*k]),z=.55+q.z*.9;const c=M[q.n]??q.kol;s.plaski(p,z,c,{});if(q.obrys>.013)s.d.kont??=[];
  if(q.obrys>.013&&!['skora','skoraC','golf','spodnie'].includes(q.n)){const n=p.length;for(let i=0;i<n;i++)s.wiel(kresk([p[i],p[(i+1)%n]],.024).map((a)=>[a[0],a[1],z+.01]),[.30,1.35,1.1],{hint:[0,0,1]});}}
 s.czesc('nić');s.rura(nicOs(oczko,CU,Y,k).map((p,i)=>[p[0],p[1],1.12]),.018,[1.9,.35,.65]);
 r.czesc('projektor');r.pud(CU-.55,CU+.55,Y-.46,Y-.30,0,1.15,STAL.map((x)=>x*2),{sc:'flrtd'});r.pud(CU-.42,CU+.42,Y-.30,Y-.27,.55,1.05,MIETA,{sc:'tf',lit:1.3});r.rura([[CU-.4,Y-.95,.02],[CU-.4,Y-.46,.9]],.03,STAL,{b:4});r.rura([[CU+.4,Y-.95,.02],[CU+.4,Y-.46,.9]],.03,STAL,{b:4});
 return{s,r};};
