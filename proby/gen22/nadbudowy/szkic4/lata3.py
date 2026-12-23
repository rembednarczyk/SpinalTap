s=open('typy2.mjs').read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:120]); s=s.replace(a,b)
def M(a,b,nowy):
    """zamień od a (włącznie) do b (wyłącznie)"""
    global s
    i=s.index(a);assert s.count(a)==1,(s.count(a),a[:80]);j=s.index(b,i+1);s=s[:i]+nowy+s[j:]
# ── narzędzia ──
M("/** Wariant światła","const ZIMNY=","")
M("/** Człowiek i roślina","const krzak=","""/** Ludzie na tle szyby: trzy pozy, 11–14 trójkątów. u: środek, z: -1 odbija w lewo. 0 opiera się o poręcz, 1 stoi bokiem z kubkiem, 2 pochyla się nad stołem. */
const POZY=[[[[-.13,0],[.1,0],[.17,.5],[.22,.8],[.1,.87],[-.08,.86],[-.2,.77],[-.17,.5]],[[.2,.79],[.45,.6],[.43,.54],[.14,.64]],[.06,.945]],
 [[[-.1,0],[.07,0],[.12,.42],[.13,.76],[.04,.86],[-.09,.86],[-.16,.7],[-.13,.4]],[[.08,.72],[.34,.7],[.34,.64],[.08,.58]],[.02,.945]],
 [[[-.24,0],[.12,0],[.2,.33],[.36,.64],[.22,.75],[-.06,.58],[-.22,.32]],[[.3,.62],[.52,.45],[.98,.45],[.98,.39],[.42,.39]],[.38,.8]]];
const czlek=(S,u,v,w,h=1.7,poza=0,z=1,P=(x,y)=>[u+x,v+y,w])=>{S.cz('ludzie');const [k,r,[gx,gy]]=POZY[poza],c=[.045,.035,.055],f=(l)=>{const q=l.map(([x,y])=>P(x*z*h/1.7,y*h));S.wach(z>0?q:q.reverse(),c);};f(k);f(r);S.wach(Array.from({length:7},(_,i)=>{const a=i*Math.PI*2/7;return P(gx*z*h/1.7+Math.cos(a)*.068*h,gy*h+Math.sin(a)*.082*h);}),c);};
/** Lampa we wnętrzu: jasny punkt na szybie, 4 trójkąty. */
const lampka=(S,u,v,w,q=.13,P=(x,y)=>[u+x,v+y,w],c=[1,.95,.8])=>{S.cz('lampa');S.wach(Array.from({length:6},(_,i)=>P(Math.cos(i*Math.PI/3)*q,Math.sin(i*Math.PI/3)*q)),c,{k:1,g:1.05,licz:0});};
/** Poświata serca albo szyldu na ścianie obok: dodawana siatka szyldów gry (k 9), gaśnie w dzień. Środek jasny, brzeg 0. */
const aureola=(S,P,rx,ry,c,g=.3,n=10)=>{if(S.L<2)return;S.cz('poświata');const m=P(0,0);for(let i=0;i<n;i++){const K=(j)=>P(Math.cos(j/n*Math.PI*2)*rx,Math.sin(j/n*Math.PI*2)*ry);S.tri(m,K(i),K(i+1),c,{k:9,g:[g,0,0]});}};
/** Poświata pasem: [a,b] przy świetle, [c,d] gaśnie. */
const odblask=(S,a,b,c,d,col,g=.3)=>{if(S.L<2)return;S.cz('poświata');S.q(a,b,c,d,col,{k:9,g:[g,g,0,0],licz:0});};
const MOSIADZ=hex('#c08a4e'),PORECZ=mul(hex('#ffab58'),.34),CHLOD=mul(hex('#7d93c4'),.3),wn=Z.wnetrze,szpr=(S,a,b,c,d,w)=>S.q([a,c,w],[b,c,w],[b,d,w],[a,d,w],C);
""")
R("s?m.sw:SZK,s?{k:1,g}:{k:4});\nconst rygiel","s?wn(m.sw,c,d,.5):Z.odbicie(a,b,c,d),s?{k:1,g}:{k:4});\nconst rygiel")
# lampa pod pomostem: plama węższa od pola między wspornikami, druga poświata na dachu
M("const lampaPod=","const okno=","""const lampaPod=(S,u,v,w,col,r=1.2,g=.3,dach=0)=>{S.cz('lampa');if(S.L>1){S.box(u-.16,u+.16,v-.3,v-.06,w-.16,w+.16,col,'flrd',{k:1,g:.95,licz:0});aureola(S,(x,y)=>[u+x,v-.03,w-y],r,r*1.5,col,g);if(dach)aureola(S,(x,y)=>[u+x,.04,w+y],r*2.2,r*1.7,col,dach);}else S.q([u-.2,v-.32,w],[u+.2,v-.32,w],[u+.2,v-.06,w],[u-.2,v-.06,w],col,{k:1,g:.95});};
""")
# ── Arkada ──
M("export const arkada=","  laczniki(S,m,{u:u0-.55,w:-3.6,v,drabina:true","""export const arkada=(S,m,{L,b,rise,D=9,szyld=null})=>{const n=Math.round(rise/3),W=Math.min(D,9.5),OT=-Math.min(6.6,W-.45),p=Math.max(1,Math.round((L-(L<10?3:3.4))/b)),u0=(L-p*b)/2,u1=L-u0,v=.95,ax=r(u0,u1,p),h=2.8,z=-1.25;
 // łuki: ciepłe, jeden zimny, jeden przygaszony, jeden ciemny; przy n 3 serce jest w oranżerii, łuki tylko dopowiadają
 const LUKI=n===2?[[MIOD,.42],[KREM,1],[hex('#ffb35c'),.95],[CYJ,.62],[KREM,.9],null]:[null,null,[MIOD,.5],[KREM,.8]];
 if(S.L===2){for(const u of ax){for(const w of [z-.15,-W/2,-W+.3])slup(S,u,w,0,v-.2,m);rygiel(S,u,v-.2,-W,.28,m,.3,.24);}for(const u of ax)wspornik(S,u,v-.5,z,.25,m,.42);plyta(S,u0-.35,u1+.35,-W,.35,v,m);if(n===3)linia(S,u0-.35,u1+.35,v-.16,.37,m);Z.balustrada(S,[[u0-.29,-3],[u0-.29,.29],[u1+.29,.29],[u1+.29,-3]],v,m.stal,.95,1.8,PORECZ);
  Z.arkada(S,u0,u1,-W,z,v,h,p*2,m,{sw:i=>LUKI[i+Math.max(0,LUKI.length-p*2)]??null});const V=v+h,k=(u1-u0)/(p*2);odblask(S,[u0,v+.02,z+.02],[u1,v+.02,z+.02],[u1,v+.02,.3],[u0,v+.02,.3],MIOD,n===2?.42:.2);
  if(n===3){const a=u0+.1,c=u1-.1,SO=2.1;plyta(S,u0-.1,u1+.1,-W,-.5,V+.16,m,.16);for(const u of ax)wspornik(S,u,V-.05,z,-.55,m,.4);Z.balustrada(S,[[u0-.04,-3],[u0-.04,-.56],[u1+.04,-.56],[u1+.04,-3]],V+.16,m.stal,.9,1.8,PORECZ);
   // rząd 0 pionowy, dalej połać: miód i krem, jedna różowa, jedna cyjan, trzy brudne
   const T=[[[KREM,.9],[MIOD,.85],[ROZ,.8],[KREM,1],[BRUD,.5],[m.sw,.9]],[[BRUD,.55],[KREM,.95],[m.sw,.85],[CYJ,.85],[KREM,.9],[BRUD,.42]],[[MIOD,.6],[BRUD,.5],[KREM,.8],[m.sw,.7],[BRUD,.38],[MIOD,.55]]];
   Z.oranzeria(S,a,c,OT,-1.15,V+.16,SO,m,{pal:[KREM,m.sw,MIOD],uklad:(i,j)=>T[Math.min(i,2)][j%6]});const K=(c-a)/6,f=-1.08;S.cz('szprosy');szpr(S,a,c,V+1.28,V+1.33,f);for(const j of [0,2,3,5])szpr(S,a+K*(j+.48),a+K*(j+.52),V+.2,V+2.2,f);
   krzak(S,a+.45,V+.18,f,1.5);krzak(S,c-.5,V+.18,f,1.25);czlek(S,a+K*2.5,V+.18,f,1.7,0);czlek(S,a+K*3.6,V+.18,f,1.62,1,-1);lampka(S,a+K*1.5,V+1.75,f+.01);lampka(S,a+K*4.3,V+1.5,f+.01,.1);aureola(S,(x,y)=>[(a+c)/2+x,V+.18,-.8+y*.3],(c-a)/2,1,MIOD,.4);odblask(S,[u0-.1,V+.14,-.48],[u1+.1,V+.14,-.48],[u1+.1,V-.5,-.48],[u0-.1,V-.5,-.48],MIOD,.35);
   // szyld obok oranżerii, na własnym stelażu od dachu
   if(szyld){const q=u1+.45;for(const x of [q+.02,q+.88])S.nbox('stelaż',x-.06,x+.06,0,v+6.3,-1.95,-1.83,C,'fblr');for(const y of [2.2,5.6])S.nbox('stelaż',u1-.1,q+.9,y,y+.12,-2.05,-1.95,C,'fbd');reklama(S,q,q+.9,v+2.6,v+6.2,-1.6,m.akc,szyld);aureola(S,(x,y)=>[u1+.03,v+3.4+y,-2.6+x],2.2,2.2,m.akc,.32);}
   Z.zbiornik(S,u0+.8,-W+1.2,V+.16,.62,1.5,ciemny(m.skora));Z.maszt(S,u0+.1,-7,V+.16,rise-V+2.6);czlek(S,u0+k*2.55,v,z+.05,1.7,1);}
  else{const w=z+.05;czlek(S,u0+k*1.45,v+.1,w,1.72,0);czlek(S,u0+k*2.42,v+.1,w,1.6,2);czlek(S,u0+k*4.5,v+.1,w,1.75,1,-1);lampka(S,u0+k*2.62,v+1.85,w+.01);lampka(S,u0+k*4.35,v+1.7,w+.01,.1);krzak(S,u0+k*3.45,v+.1,w,1.2);Z.balustrada(S,[[u0,-4],[u0,z],[u1,z],[u1,-4]],V,m.stal,.9);odblask(S,[u0,V-.32,z+.32],[u1,V-.32,z+.32],[u1,V+.02,z+.32],[u0,V+.02,z+.32],MIOD,.34);const c=L/2,q=Math.min(p*b/2-.4,3.1);Z.taras(S,c-q,c+q,Math.max(-5,.6-W),-1.75,V,rise-V,m,{m:4,akc:m.sw});Z.maszt(S,u1-.6,-W+1.2,V,5);Z.zbiornik(S,u0+1,-W+1.3,V,.8,1.3,ciemny(m.skora));}
""")
R(",[u1-.5,V+(n===3?.16:0),-W+3]]});}\n",",[u1-.5,V+(n===3?.16:0),-W+3]]});}\n")
R("s=n===2&&Math.abs(i-(lk>>1)+.5)<(BOG()?2:1);S.wach([[a,v+.35,z+.03],[c,v+.35,z+.03],[c,V-1,z+.03],[(a+c)/2,V-.45,z+.03],[a,V-1,z+.03]],s?m.sw:SZK,s?{k:1,g:.75}:{k:4});}","s=n===2&&Math.abs(i-(lk>>1)+.5)<2;S.wach([[a,v+.2,z+.03],[c,v+.2,z+.03],[c,V-.95,z+.03],[(a+c)/2,V-.4,z+.03],[a,V-.95,z+.03]],s?wn(i===(lk>>1)+1?CYJ:i%2?KREM:m.sw,v,V,.5):SZK,s?{k:1,g:.85}:{k:4});}")
M("for(let i=0;i<(S.L?3:1);i++){const k=(c-a)/(S.L?3:1)","for(const [x,z2] of [[c,1],[a,-1]])","const kw=S.L?[[KREM,.9],[ROZ,.75],[m.sw,1],[BRUD,.5]]:[[m.sw,.8]];kw.forEach(([q,g],i)=>{const k=(c-a)/kw.length,A=a+k*i+.06,B=a+k*(i+1)-.06;S.q([A,V,F],[B,V,F],[B,y,F],[A,y,F],wn(q,V,y,.55),{k:1,g});const [q2,g2]=S.L?[[BRUD,.55],[KREM,.8],[CYJ,.75],[m.sw,.7]][i]:[q,.6];S.q([A,y,F],[B,y,F],[B,t,(OT+F)/2],[A,t,(OT+F)/2],q2,{k:1,g:g2});});")
R("KREM=hex('#ffc862');","KREM=hex('#ffc862'),BRUD=hex('#8a6a3c');")
# ── Gołębnik: trzy łuki ze szprosami i półkami gniazd, okrągły łuk ──
M("if(S.L>1){/* galeryjka","\n for(let j=S.L>1?rz-1:0;j<J;j++)","""if(S.L>1){/* galeryjka: trzy łuki z wnętrzem zamiast dolnych rzędów gniazd; na bokach po dwa */const K=2*a/3,LK=(P,e,y,Y,kol,g)=>{S.cz('łuk okna');const l=[P(-e,y),P(e,y)];for(let i=0;i<=6;i++){const t=i/6*Math.PI;l.push(P(Math.cos(t)*e,Y+Math.sin(t)*e*.9));}S.wach(l,wn(kol,y,Y+e,.42),{k:1,g});S.cz('szprosy');for(const [p,q,r2,t] of [[-.025,.025,y,Y+e*.86],[-e,e,Y-.03,Y+.03]])S.q(P(p,r2,1),P(q,r2,1),P(q,t,1),P(p,t,1),C);S.cz('regał gniazd');S.q(P(-e,y+.5,1),P(-e*.35,y+.5,1),P(-e*.35,y+.56,1),P(-e,y+.56,1),C);},y=v+.12,Y=v+1.25;
  for(let i=0;i<3;i++){const x=c-a+K*(i+.5);LK((q,t,d=0)=>[x+q,t,w+a+.03+d*.015],K/2-.09,y,Y,[MIOD,KREM,BRUD][i],[.85,1,.75][i]);}
  czlek(S,c+.14,y,w+a+.06,1.55,0,-1);krzak(S,c-K-.05,y,w+a+.06,.85);lampka(S,c-.16,v+1.45,w+a+.055,.09);
  for(const z of [-1,1]){const x=c+z*(a+.03);[[w+.85,KREM,.85],[w-.55,MIOD,.55]].forEach(([w0,kol,g])=>LK((q,t,d=0)=>[x+z*d*.015,t,w0-z*q],.5,y,Y,kol,g));const X=c+z*(a+.06);czlek(S,0,0,0,1.55,1,1,(q,t)=>[X,y+t,w+.78-z*q]);}
  odblask(S,[c-a,v+.02,w+a+.05],[c+a,v+.02,w+a+.05],[c+o,v+.02,w+o],[c-o,v+.02,w+o],MIOD,.45);}""")
R("[c+o-.06,w+o-.06],[c+o-.06,w-o+.06]],v,m.stal);}","[c+o-.06,w+o-.06],[c+o-.06,w-o+.06]],v,m.stal,.95,1.8,PORECZ);}")
M(" for(let j=S.L>1?rz-1:0;j<J;j++)"," if(S.L>1){S.cz('grzęda')",""" for(let j=S.L>1?rz-1:0;j<J;j++)for(let i=0;i<k;i++){const x=c-a+q*(i+.5),y=v+.35+j*(h-.35)/J,g=S.L>1?.17:.3,H=S.L>1?.42:.6;if(S.L===1&&j===0){/* średnia: ciepła galeryjka z trzech łuków */const G=q/2-.08;S.wach([[x-G,v+.15,w+a+.03],[x+G,v+.15,w+a+.03],[x+G,v+1.15,w+a+.03],[x,v+1.55,w+a+.03],[x-G,v+1.15,w+a+.03]],wn([MIOD,KREM,m.cieple][i],v,v+1.5,.45),{k:1,g:.9});continue;}
  S.q([x-g,y,w+a+.03],[x+g,y,w+a+.03],[x+g,y+H,w+a+.03],[x-g,y+H,w+a+.03],SZK);if(S.L>1){S.q([c+a+.03,y,w-(x-c)+g],[c+a+.03,y,w-(x-c)-g],[c+a+.03,y+H,w-(x-c)-g],[c+a+.03,y+H,w-(x-c)+g],SZK);S.q([c-a-.03,y,w+(x-c)-g],[c-a-.03,y,w+(x-c)+g],[c-a-.03,y+H,w+(x-c)+g],[c-a-.03,y+H,w+(x-c)-g],SZK);}}
""")
R("m.cieple][i]","hex('#ffb35c')][i]")
R("LT=BOG()?.62:.5,y1=rise-(BOG()?1.25:1.05)","LT=.62,y1=rise-1.25")
# ── Warsztat: przeszklona hala pod szedami ──
M("S.cz('pas okien');const q=S.L>1?zb*2","\n if(S.L>1){S.cz('pilaster')","""S.cz('szyba hali');{/* serce: jedna przeszklona hala za pilastrami; jedno pole z roletą, jedno przygaszone */const q=S.L?zb:Math.min(zb,4),Q=(u1-u0)/q,PO=[[KREM,.95,0],[m.sw,1,.0],[BRUD,.6,.9],[MIOD,.8,0],[KREM,.85,.5],[MIOD,.6,0]];for(let i=0;i<q;i++){const A=u0+Q*i+.14,B=u0+Q*(i+1)-.14,y=v+.3,Y=y0-.3,[c,g,ro]=PO[i%6],w=f+.04;if(!S.L){if(!(i%2))S.q([A,y,w],[B,y,w],[B,Y,w],[A,Y,w],m.sw,{k:1,g:.7});continue;}const T=Y-(S.L>1?ro:0);S.q([A,y,w],[B,y,w],[B,T,w],[A,T,w],wn(c,y,Y,.4),{k:1,g});if(S.L>1){S.cz('szprosy');if(ro)S.q([A,T,w],[B,T,w],[B,Y,w],[A,Y,w],ciemny(m.stal));for(const t of i%2?[.36,.7]:[.5])szpr(S,A+(B-A)*t-.03,A+(B-A)*t+.03,y,T,w+.02);szpr(S,A,B,y+1.05,y+1.11,w+.02);S.cz('szyba hali');}}
  if(S.L>1){const w=f+.075;czlek(S,u0+Q*.45,v+.3,w,1.6,2);czlek(S,u0+Q*1.62,v+.3,w,1.72,0,-1);S.cz('wóz');S.wach([[u0+Q*1.12,v+.3,w],[u0+Q*1.45,v+.3,w],[u0+Q*1.45,v+.95,w],[u0+Q*1.2,v+1.05,w]],[.05,.04,.06]);lampka(S,u0+Q*.7,v+1.9,w);lampka(S,u0+Q*1.35,v+1.75,w,.1);odblask(S,[u0,v,f+.17],[u1,v,f+.17],[u1,v-.7,f+.17],[u0,v-.7,f+.17],MIOD,.2);if(n===2)odblask(S,[u0,v,f],[u1,v,f],[u1,.12,-.1],[u0,.12,-.1],MIOD,.34);}}
""")
R("const SW=BOG()||i!==Math.floor(zb/2);","const SW=true;")
R("const q=BOG()&&i===1&&j===1?CYJ:kol[(i+j)%3];S.wach(pt,SW?q:SZK,SW?{k:1,g:[1,.8,.92][(i*2+j)%3]}:{k:4});}if(S.L>1&&SW&&i!==1)czlek(S,c-k*.3,y0+.1,f+.06,1.05);S.cz('szedy');}","const q=i===1&&j===1?CYJ:kol[(i+j)%3];S.wach(pt,wn(q,y0,y1,.55),{k:1,g:[.95,.7,.5][(i*2+j)%3]});}S.cz('szedy');}")
R("SW&&(BOG()||j===0)?[m.sw,KREM,MIOD][j]:SZK,SW&&(BOG()||j===0)?{k:1,g:.85-.15*j}:{k:4});","[m.sw,KREM,MIOD][j],{k:1,g:.8-.18*j});")
R("if(S.L){const c=u0+k*Math.min(zb-.5,1.5),y=y0-.35;","if(S.L){const c=u0+k*(zb-.12),y=y0-.35;")
# ── Kapsuły ──
R("s=n===3||n===6||n===5&&globalThis.WAR!=='A';S.wach(Array.from({length:6},(_,z)=>[cx+Math.cos((z+.5)*Math.PI/3)*.95,cy+Math.sin((z+.5)*Math.PI/3)*.72,.03]),s?m.sw:SZK,s?{k:1,g:.8}:{});}","s=n===3||n===6||n===5;S.wach(Array.from({length:6},(_,z)=>[cx+Math.cos((z+.5)*Math.PI/3)*.95,cy+Math.sin((z+.5)*Math.PI/3)*.72,.03]),s?wn(n===6?ROZ:m.sw,cy-.7,cy+.7,.4):Z.odbicie(cx-.9,cx+.9,cy-.7,cy+.7),s?{k:1,g:.85}:{});}")
M("const R=.6,n=S.L>1?8:6;S.cz('okno kapsuły');","\n for(let j=0;j<rz;j++){S.warstwa(g0,g1,KD[j]","""const R=s?.76:.6,n=S.L>1?10:6,H=h/2+.05,Y=P(0,H)[1];S.cz('okno kapsuły');const E=Array.from({length:n},(_,i)=>{const z=(i+.5)/n*Math.PI*2;return P(Math.cos(z)*R*1.35,H+Math.sin(z)*R,.03);}),kol=[m.sw,KREM,MIOD,ROZ][s-1],us0=Math.min(...E.map(e=>e[0])),us1=Math.max(...E.map(e=>e[0]));S.wach(E,s?wn(kol,Y-R,Y+R,s===4?.3:.38):Z.odbicie(us0,us1,Y-R,Y+R),s?{k:1,g:[1,.85,.8,.6][s-1]}:{});
  if(s&&S.L>1){S.swieci++;/* wnętrze: prycza, półka, lampka; w dwóch ktoś leży albo siedzi */const w=.06,q=(a,b,c,d,z=w,K=[.07,.05,.06])=>S.q(P(a,c,z),P(b,c,z),P(b,d,z),P(a,d,z),K);S.cz('wnętrze kapsuły');q(-R*1.2,R*1.2,H-R*.52,H-R*.34);if(s!==1)q(R*.45,R*1.22,H+R*.12,H+R*.2);q(s%2?-R*.62:R*.3,s%2?-R*.56:R*.36,H-R*.9,H+R*.9);lampka(S,0,0,0,.085,(x,y)=>P((s%2?.5:-.62)+x,H+R*.5+y,w));if(s<3)czlek(S,0,0,0,s===1?1.15:1.02,2,s===1?1:-1,(x,y)=>P(x+(s===1?-.12:.2),H-R*.42+y,w+.02));S.cz('poświata');}else if(s)S.swieci++;};""")
R("q=lit.findIndex(([x,y])=>x===I&&y===j),s=q>=0&&q<(globalThis.WAR==='A'?3:4)?q+1:0;","q=lit.findIndex(([x,y])=>x===I&&y===j),s=q+1;")
# ── Nawis ──
R("(globalThis.WAR==='A'?.45:1)","1")
M("if(S.L>1){const k=Math.max(4,Math.round(2*hu(i)/2.72))","for(const [u,z] of [[b,1],[a,-1]]){const l=[[u+z*.03,v+1.1,w-.4]","""if(S.L>1){const T=i===n-1;S.cz('okna w pasie');if(!T){const k=Math.max(4,Math.round(2*hu(i)/2.72)),q=(b-a)/k;for(let j=0;j<k;j++)okno(S,a+q*j+.22,a+q*(j+1)-.22,v+1.1,v+1.72,w+.03,m,false);/* klatka schodowa: jedno słabe okno na piętro, w jednym pionie */const x=c+hu0*.62;S.q([x-.3,v+.5,w+.045],[x+.3,v+.5,w+.045],[x+.3,v+2,w+.045],[x-.3,v+2,w+.045],wn(MIOD,v+.5,v+2,.4),{k:1,g:.22+.16*i});}
   else{/* serce: osiem kwater różnej szerokości, dwie zgaszone, jedna przygaszona, jedna zimna */const SZ=[1.35,.75,1.7,.95,1.25,.7,1.5,1.05],KO=[[KREM,.95],[MIOD,.8],[m.sw,1],null,[KREM,.85],[CYJ,.55],[MIOD,.95],null],s0=SZ.reduce((x,y)=>x+y),y=v+.72,Y=v+2.06;let u=a+.12;const W0=(b-a-.24)/s0;SZ.forEach((s,j)=>{const A=u+.07,B=u+s*W0-.07,q=KO[j];u+=s*W0;S.cz('okna w pasie');S.q([A,y,w+.03],[B,y,w+.03],[B,Y,w+.03],[A,Y,w+.03],q?wn(q[0],y,Y,.42):Z.odbicie(A,B,y,Y),q?{k:1,g:q[1]}:{k:4});S.cz('szprosy');if(s>.8)szpr(S,A+(B-A)*(j%3?.36:.62)-.03,A+(B-A)*(j%3?.36:.62)+.03,y,Y,w+.045);if(j%2===0)szpr(S,A,B,Y-.42,Y-.37,w+.045);if(j===0)czlek(S,A+(B-A)*.3,y,w+.06,1.15,0);if(j===2){czlek(S,A+(B-A)*.18,y,w+.06,1.12,2);lampka(S,A+(B-A)*.8,Y-.25,w+.055,.09);}if(j===6)czlek(S,A+(B-A)*.75,y,w+.06,1.2,1,-1);if(j===4)lampka(S,A+(B-A)*.5,Y-.28,w+.055,.09);});odblask(S,[a,v+.26,w+.06],[b,v+.26,w+.06],[b,v+.7,w+.06],[a,v+.7,w+.06],MIOD,.0);}
""")
R("(i===n-1&&globalThis.WAR!=='A'?[MIOD,{k:1,g:.6}]:[SZK,{k:4}])","(i===n-1?[wn(MIOD,v+1.1,v+1.72,.5),{k:1,g:.6}]:[SZK,{k:4}])")
R("reklama(S,c-q,c+q,t-q,t,ww,hex('#ffb000'),0);","reklama(S,c-q,c+q,t-q,t,ww,hex('#ffb000'),0);aureola(S,(x,y)=>[c+x,y1W+y,F(n-2)+.08],q*1.5,h*.62,hex('#ffb000'),.34,12);aureola(S,(x,y)=>[c+x,V-.33,ww-.1+y],q*1.3,.7,hex('#ffb000'),.4);")
R("aureola(S,(x,y)=>[c+x,y1W+y,","aureola(S,(x,y)=>[c+x,v0+h*(n-2)+h*.5+y,")
# ── Jarzmo ──
R("lampaPod(S,c-(b-a)*.22,yB-.37,wf-1.3,LAMPA,1.4,BOG()?.4:.3);","lampaPod(S,c-(b-a)*.22,yB-.37,wf-1.3,LAMPA,1.4,.42,.2);if(bokAd){/* reklama w obrysie neonu na bocznej ścianie bloku: plan za kliniką, jak LUBLIN 2077 we wzorze */const z=bokAd,x=(z>0?b:a)+z*.05,y=yT-3.6,q=2.3,W0=wf-3.4,P=(s,t,d=0)=>[x+z*d,y+t,W0-z*s*q];S.cz('reklama');S.q(P(-1,-1.25),P(1,-1.25),P(1,1.25),P(-1,1.25),C);S.q(P(-1,-1.25,.04),P(1,-1.25,.04),P(1,1.25,.04),P(-1,1.25,.04),hex('#b46cff'),{k:5,s:1,licz:0,uv:[[0,0],[1,0],[1,1],[0,1]]});aureola(S,(s,t)=>[x+z*.02,y+t,W0-z*s],3.2,2.2,hex('#b46cff'),.22);}")
R("u1=L-u0,rise,D=10.5})=>{const g=.75","u1=L-u0,rise,D=10.5,bokAd=0})=>{const g=.75")
R("{L:10.72,u0:.27,u1:10.45,rise:18}","{L:10.72,u0:.27,u1:10.45,rise:18,bokAd:-1}")
# ── Akwedukt: serce = sala, rozeta przygaszona ──
R("if(S.L<2&&i!==0&&i!==luki-1||globalThis.WAR==='A'&&i>sr)continue;","if(S.L<2&&i!==0&&i!==luki-1)continue;")
M("  if(S.L<2){S.q([A,.3,w],[E,.3,w]","\n const nl=S.L>1?8","""  if(S.L<2){S.wach([[A,.3,w],[E,.3,w],[E,y,w],[x+R*.6,y+H*.8,w],[x-R*.6,y+H*.8,w],[A,y,w]],wn(i?hex('#ffb35c'):KREM,0,y+H,.4),{k:1,g:.95});continue;}
  /* sala: cztery kwatery z gradientem, belka i szprosy, rząd wiszących lamp, ludzie przy barierce */const kol=[KREM,hex('#ffb35c'),MIOD,KREM],K=4,o=i>sr?1:0;for(let j=0;j<K;j++){const p=A+(E-A)*j/K+.05,q=A+(E-A)*(j+1)/K-.05,t=z=>y+H*Math.sqrt(Math.max(0,1-((z-x)/R)**2)),br=(j+o*2)%4===3,G=br?.55:[1,.88,.95,.8][(j+o)%4],b=wn(br?BRUD:kol[(j+o)%4],.35,y+H*.7,.36);S.wach([[p,.35,w],[q,.35,w],[q,y,w],[p,y,w]],b,{k:1,g:G});S.wach([[p,y+.1,w],[q,y+.1,w],[q,Math.max(y+.12,t(q)-.05),w],[p,Math.max(y+.12,t(p)-.05),w]],kol[(j+o+1)%4],{k:1,g:G*.85});}
  S.cz('szprosy');szpr(S,A,E,2.35,2.43,w+.02);for(let j=0;j<3;j++){const u=A+(E-A)*(j+.5)/3;szpr(S,u-.015,u+.015,y+.4-(j%2)*.5,y+H*.75,w+.03);lampka(S,u,y+.3-(j%2)*.5,w+.04,.17);}
  czlek(S,x-.9,.4,w+.05,1.75,0);czlek(S,x+.1,.4,w+.05,1.62,1,-1);if(!o)czlek(S,x+1.25,.4,w+.05,1.7,2);krzak(S,o?x+1.2:A+.6,.4,w+.05,1.6);odblask(S,[A,.03,w+.1],[E,.03,w+.1],[E,.03,w1+1.4],[A,.03,w1+1.4],MIOD,.55);for(const [u,z] of [[A,1],[E,-1]])odblask(S,[u+z*.02,.3,w+.05],[u+z*.02,y,w+.05],[u+z*.02,y,w1],[u+z*.02,.3,w1],MIOD,.5);}""")
R("(8 klin","(8 klin",0)
M("const q=R-.42;/* witraż","S.cz('szprosy');for(let i=0;i<4;i++){const z=i*Math.PI/4;","const q=R-.42;/* witraż: ciemne wino, co piąty klin jaśniejszy, bursztynowy środek z lampą w sali obrad */for(let i=0;i<N;i++)S.tri([c,my,wL-.12],K(q,i,wL-.12),K(q,i+1,wL-.12),mix(m.akc,[.25,.03,.16],[.75,.55,.85,.3,.65][i%5]),{k:1,g:[1,.55,.55]});S.wach(Array.from({length:10},(_,i)=>[c+Math.cos(i*Math.PI/5)*q*.44,my+Math.sin(i*Math.PI/5)*q*.44,wL-.1]),MIOD,{k:1,g:.95});for(let i=0;i<N;i+=1)S.tri(K(R+.02,i,wL-.02),K(R+1.5,i+.5,w1+.06),K(R+.02,i+1,wL-.02),[0,0,0],{k:9,g:0});aureola(S,(x,y)=>[c+x,my+y,w1+.05],R+1.7,R+1.5,m.akc,.42,14);")
R("for(let i=0;i<N;i+=1)S.tri(K(R+.02,i,wL-.02),K(R+1.5,i+.5,w1+.06),K(R+.02,i+1,wL-.02),[0,0,0],{k:9,g:0});","")
R("}else S.wach(Array.from({length:N},(_,i)=>K(S.L?R-.35:R,i,wL+.01)),m.akc,{k:1,g:.85});S.swieci++;","}else{S.wach(Array.from({length:N},(_,i)=>K(S.L?R-.35:R,i,wL+.01)),mix(m.akc,[.25,.03,.16],.45),{k:1,g:.85});if(S.L){S.wach([0,1,2,3].map(i=>[c+Math.cos(i*Math.PI/2)*.95,my+Math.sin(i*Math.PI/2)*.95,wL+.03]),MIOD,{k:1,g:.9});S.cz('szprosy');szpr(S,c-R*.8,c+R*.8,my-.05,my+.05,wL+.05);szpr(S,c-.05,c+.05,my-R*.8,my+R*.8,wL+.05);}}S.swieci++;")
R("linia(S,u0,u1,yM-.26,w1+.52,m);","linia(S,u0,u1,yM-.26,w1+.52,m,.45);")
R("const linia=(S,u0,u1,v,w,m)=>","const linia=(S,u0,u1,v,w,m,g=.85)=>");R("m.akc,{k:7,g:.85,licz:0});}};\n/** Łączniki","m.akc,{k:7,g,licz:0});}};\n/** Łączniki")
# ── Wodociąg: rąbek = odwrócona powłoka, więc zawsze na krawędzi widzianej z danego miejsca ──
M("if(S.L>1){S.cz('rąbek');/* łuk krawędzi zbiornika","\n if(S.L>1){S.cz('rura')","if(S.L>1){S.cz('rąbek');const q=R+.14;/* tylna strona powłoki większej o 5 cm: widać ją tylko poza obrysem zbiornika */for(let j=0;j<N;j++){const K=(i,y,Q)=>{const z=i/N*Math.PI*2;return [c+Math.cos(z)*Q,y,w-Math.sin(z)*Q];};S.q(K(j+1,v+.05,q),K(j,v+.05,q),K(j,yT,q),K(j+1,yT,q),ZIMNY,{k:7,g:.4,licz:0});S.q(K(j+1,yT,q+.02),K(j,yT,q+.02),K(j,rise-.24,.55),K(j+1,rise-.24,.55),ZIMNY,{k:7,g:.4,licz:0});}}}});")
R("hex('#ffc27a'),Math.min(1.6,(P1-P0)/3-.06),BOG()?.55:.4);","hex('#ffc27a'),Math.min(1.15,(P1-P0)/3-.06),.75,.42);")
R("[P1-.06,WYSIEG-.06],[P1-.06,w-R]],v,m.stal);else if(S.L){S.cz('balustrada')","[P1-.06,WYSIEG-.06],[P1-.06,w-R]],v,m.stal,.95,1.8,CHLOD);else if(S.L){S.cz('balustrada')")
R("g:i===0?(BOG()?.7:.42):.16}","g:i===0?.7:.16}")
assert 'BOG' not in s and 'WAR' not in s,[s[i-60:i+40] for i in range(len(s)) if s.startswith(('BOG','WAR'),i)]
open('typy2.mjs','w').write(s)
