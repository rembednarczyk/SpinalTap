import re
def lataj(f,par):
    s=open('../szkic2/'+f).read()
    for i,(a,b) in enumerate(par):
        n=s.count(a)
        assert n==1,(f,i,n,a[:80])
        s=s.replace(a,b)
    open(f,'w').write(s)
T=[]
R=lambda a,b:T.append((a,b))
# ── narzędzia ──
R("const okno=(S,a,b,c,d,w,m,s,g=.8)",r"""/** Wariant światła: A oszczędny, B bliższy wzorowi. */
export const BOG=()=>globalThis.WAR!=='A';
const ZIMNY=hex('#7d93c4'),LAMPA=hex('#d8e6ff'),MIOD=hex('#ff9338'),ROZ=hex('#ff4fae'),CYJ=hex('#58d4f5'),KREM=hex('#ffc862');
/** Człowiek i roślina na tle szyby: ciemne sylwetki, 8 i 3 trójkąty. */
const czlek=(S,u,v,w,h=1.65)=>{S.cz('ludzie');const c=[.05,.04,.06];S.wach([[u-.15,v,w],[u+.15,v,w],[u+.24,v+h*.76,w],[u+.06,v+h*.83,w],[u-.06,v+h*.83,w],[u-.24,v+h*.76,w]],c);glowa(S,(x,y)=>[u+x,v+h*.92+y,w],.125,c);};
const glowa=(S,P,q,c)=>S.wach(Array.from({length:6},(_,i)=>P(Math.cos(i*Math.PI/3)*q*.85,Math.sin(i*Math.PI/3)*q)),c);
const krzak=(S,u,v,w,h=1.1)=>{S.cz('rośliny');for(const d of [-.42,.05,.5])S.tri([u-.09,v,w],[u+.09,v,w],[u+d,v+h*(1-Math.abs(d)*.6),w],[.05,.085,.07]);};
/** Zimny rąbek krawędzi: pasek 7 cm od strony ulicy, 2 trójkąty; tnie ciemną bryłę od nieba. */
const rabek=(S,u0,v0,u1,v1,w,g=.34)=>{S.cz('rąbek');const pion=Math.abs(v1-v0)>Math.abs(u1-u0),a=pion?.035:0,b=pion?0:.035;const p=[[u0-a,v0-b,w],[u1+(pion?-a:a),v1-b,w],[u1+a,v1+b,w],[u0+(pion?a:-a),v0+b,w]];S.q(...(pion?[p[0],[u0+a,v0,w],[u1+a,v1,w],[u1-a,v1,w]]:[[u0,v0-b,w],[u1,v1-b,w],[u1,v1+b,w],[u0,v0+b,w]]),ZIMNY,{k:7,g,licz:0});};
/** Rąbek na boku bryły (zwrócony w lewo albo w prawo). */
const rabekB=(S,u,z,w0,w1,v0,v1,g=.34)=>{S.cz('rąbek');const l=[[u,v0,w1],[u,v0,w0],[u,v1,w0],[u,v1,w1]];S.q(...(z>0?l:[l[1],l[0],l[3],l[2]]),ZIMNY,{k:7,g,licz:0});};
/** Lampa pod pomostem i jej jasna plama na spodzie. */
const lampaPod=(S,u,v,w,col,r=1.5,g=.2)=>{S.cz('lampa');if(S.L>1){S.box(u-.16,u+.16,v-.3,v-.06,w-.16,w+.16,col,'flrd',{k:1,g:.95,licz:0});for(const [q,e] of [[r,g*.55],[r*.55,g]])S.wach(Array.from({length:8},(_,i)=>[u+Math.cos(-i*Math.PI/4)*q*1.5,v-(q===r?.015:.03),w-Math.sin(-i*Math.PI/4)*q]),col,{k:1,g:e,licz:0});}else S.q([u-.2,v-.32,w],[u+.2,v-.32,w],[u+.2,v-.06,w],[u-.2,v-.06,w],col,{k:1,g:.95});};
const okno=(S,a,b,c,d,w,m,s,g=.8)""")
R("m.akc,{k:1,g:.85,licz:0});}};\n/** Łączniki","m.akc,{k:7,g:.85,licz:0});}};\n/** Łączniki")
# ── Arkada ──
R("{sw:i=>n===2&&(i===p*2-2||i===p*2-3)?.75:0,kol:m.sw}","{sw:i=>{const s=n===2?i-(p-(BOG()?2:1)):i-(p*2-2),K=n===2?(BOG()?[.8,.95,.7,.85]:[.9,.7]):(BOG()?[.62,.8]:[]);return s>=0&&s<K.length?K[s]:0;},kol:m.sw,boki:'lr',ciemneBoki:true}")
R("plyta(S,u0,u1,-W,-.75,V+.16,m,.16);for(const u of ax)wspornik(S,u,V-.05,z,-.8,m,.4);Z.balustrada(S,[[u0-.04,-3],[u0-.04,-.81],[u1+.04,-.81],[u1+.04,-3]],V+.16,m.stal,.9);Z.oranzeria(S,a,c,OT,-2.2,V+.16,1.75,m,{pal:[m.sw,mix(m.sw,[1,.5,.2],.4),mix(m.sw,[1,.9,.6],.5)]});",
"const SO=BOG()?2.1:1.95;plyta(S,u0,u1,-W,-.5,V+.16,m,.16);for(const u of ax)wspornik(S,u,V-.05,z,-.55,m,.4);Z.balustrada(S,[[u0-.04,-3],[u0-.04,-.56],[u1+.04,-.56],[u1+.04,-3]],V+.16,m.stal,.9);Z.oranzeria(S,a,c,OT,-1.15,V+.16,SO,m,BOG()?{pal:[KREM,m.sw,MIOD],bar:[ROZ,CYJ],pb:.2,p:.93,g:1}:{pal:[m.sw,MIOD],bar:[CYJ],pb:.1,p:.62,g:.92});krzak(S,a+.5,V+.18,-1.09,1.5);krzak(S,c-.6,V+.18,-1.09,1.2);")
R("S.cz('ludzie');for(const [x,g] of [[a+(c-a)*.35,.5],[a+(c-a)*.72,.45]]){S.q([x-.22,V+.2,-2.12],[x+.22,V+.2,-2.12],[x+.16,V+1.5,-2.12],[x-.16,V+1.5,-2.12],C);S.wach([0,1,2,3,4,5].map(i=>[x+Math.cos(i*1.047)*.14,V+1.66+Math.sin(i*1.047)*.15,-2.12]),C);}","czlek(S,a+(c-a)*.42,V+.2,-1.08);if(BOG())czlek(S,a+(c-a)*.55,V+.2,-1.08,1.75);")
R("Z.maszt(S,a-.3,-7,V+.16,rise-V+2.6);}","Z.maszt(S,a-.3,-7,V+.16,rise-V+2.6);if(BOG())czlek(S,u0+(u1-u0)*(p*2-1.42)/(p*2),v+.36,z+.05);}")
R("Z.balustrada(S,[[u0,-4],[u0,z],[u1,z],[u1,-4]],V,m.stal,.9);","{const k=(u1-u0)/(p*2),j=p-(BOG()?2:1);czlek(S,u0+k*(j+.62),v+.36,z+.05);if(BOG()){czlek(S,u0+k*(j+2.4),v+.36,z+.05,1.75);krzak(S,u0+k*(j+3.5),v+.36,z+.05,1.1);czlek(S,L/2+.8,V,-1.62,1.7);}}Z.balustrada(S,[[u0,-4],[u0,z],[u1,z],[u1,-4]],V,m.stal,.9);")
R("s=n===2&&i===lk-2;S.wach([[a,v+.35,z+.03]","s=n===2&&Math.abs(i-(lk>>1)+.5)<(BOG()?2:1);S.wach([[a,v+.35,z+.03]")
R("const a=u0+.35,c=u1-.35,y=V+1.75,t=y+1.9;S.warstwa(a,c,OT,-2.2,V,t);","const a=u0+.35,c=u1-.35,y=V+1.9,t=y+1.9,F=-1.2;S.warstwa(a,c,OT,F,V,t);")
R("S.box(a,c,V,y,OT,-2.2,ciemny(m.stal),'lr');","S.box(a,c,V,y,OT,F,ciemny(m.stal),'lr');")
R("s=i!==1;const o=s?{k:1,g:.62}:{k:4},q=s?m.sw:SZK;S.q([A,V,-2.2],[B,V,-2.2],[B,y,-2.2],[A,y,-2.2],q,o);S.q([A,y,-2.2],[B,y,-2.2],[B,t,(OT-2.2)/2],[A,t,(OT-2.2)/2],q,{...o,g:.5});}","s=globalThis.WAR!=='A'||i!==1;const o=s?{k:1,g:.9}:{k:4},q=s?[m.sw,KREM,MIOD][i]:SZK;S.q([A,V,F],[B,V,F],[B,y,F],[A,y,F],q,o);S.q([A,y,F],[B,y,F],[B,t,(OT+F)/2],[A,t,(OT+F)/2],q,{...o,g:.7});}")
R("const l=[[x,y,-2.2],[x,y,OT],[x,t,(OT-2.2)/2]];","const l=[[x,y,F],[x,y,OT],[x,t,(OT+F)/2]];")
R("S.q([c,y,OT],[a,y,OT],[a,t,(OT-2.2)/2],[c,t,(OT-2.2)/2],ciemny(m.stal));}","S.q([c,y,OT],[a,y,OT],[a,t,(OT+F)/2],[c,t,(OT+F)/2],ciemny(m.stal));}")
# ── Gołębnik: latarenka i galeryjka ──
R("const k=S.L>1?5:3,q=2*a/k,J=S.L>1?rz:S.L?2:0;for(let j=0;j<J;j++)for(let i=0;i<k;i++){const s=(j===1&&i===1)||(j===0&&i===k-1&&S.L>1);","const k=S.L>1?5:3,q=2*a/k,J=S.L>1?rz:S.L?2:0;if(S.L>1){/* galeryjka: trzy wielkie łuki zamiast dolnych rzędów gniazd */const K=2*a/3;for(let i=0;i<3;i++){const x=c-a+K*(i+.5),e=K/2-.13,y=v+.12,Y=v+1.35,s=BOG()||i===1;S.cz('łuk okna');S.wach([[x-e,y,w+a+.03],[x+e,y,w+a+.03],[x+e,Y,w+a+.03],[x+e*.6,Y+.32,w+a+.03],[x,Y+.42,w+a+.03],[x-e*.6,Y+.32,w+a+.03],[x-e,Y,w+a+.03]],s?[KREM,hex('#ffc070'),MIOD][(i+1)%3]:SZK,s?{k:1,g:[.85,1,.75][i]}:{});}czlek(S,c+.12,v+.12,w+a+.06,1.5);if(BOG()){krzak(S,c-K,v+.12,w+a+.06,.9);for(const z of [-1,1]){S.cz('łuk okna');const x=c+z*(a+.03);for(const [w0,kol,g] of [[w+.85,KREM,.85],[w-.55,MIOD,.75]]){const e=.5,l=[[v+.12,e],[v+.12,-e],[v+1.35,-e],[v+1.67,-e*.6],[v+1.77,0],[v+1.67,e*.6],[v+1.35,e]].map(([y,d])=>[x,y,w0+d]);S.wach(z>0?l:l.reverse(),kol,{k:1,g});}S.cz('ludzie');const X=c+z*(a+.06),P=[[-.15,0],[.15,0],[.24,1.2],[.06,1.31],[-.06,1.31],[-.24,1.2]].map(([d,y])=>[X,v+.12+y,w+.7-d]);S.wach(z>0?P:P.reverse(),[.05,.04,.06]);const H=Array.from({length:6},(_,i)=>[X,v+1.57+Math.sin(i*1.047)*.125,w+.7-Math.cos(i*1.047)*.11]);S.wach(z>0?H:H.reverse(),[.05,.04,.06]);}}}\n for(let j=S.L>1?rz-1:0;j<J;j++)for(let i=0;i<k;i++){const s=S.L<2&&j===1&&i===1;")
R("const O=a+.4,y0=v+h,y1=rise-.6;","const O=a+.4,y0=v+h,LT=BOG()?.62:.5,y1=rise-(BOG()?1.25:1.05);")
R("[c+x*.35,y1,w+y*.35],[c+X*.35,y1,w+Y*.35]","[c+x*LT,y1,w+y*LT],[c+X*LT,y1,w+Y*LT]")
R("S.box(c-.35,c+.35,y1,rise-.05,w-.35,w+.35,m.akc,S.L?'flr':'f',{k:1,licz:0,g:.6});if(S.L>1)S.walec(c,w,rise-.05,rise,.5,.45,4,C,{faza:Math.PI/4});",
"{const e=LT-.05;if(S.L>1){/* dwie szyby na bok, słupki to przerwy */S.box(c-e,c+e,y1,rise-.2,w-e,w+e,C,'flrb');for(const [x,z] of [[0,1],[1,0],[-1,0]])for(const d of [-1,1]){const P=(t,y)=>[c+x*(e+.02)+(z?t:0),y,w+z*(e+.02)+(z?0:-x*t)],A=d<0?-e+.05:.04,E=d<0?-.04:e-.05;S.q(P(A,y1+.08),P(E,y1+.08),P(E,rise-.3),P(A,rise-.3),mix(m.akc,[1,1,1],d<0?.25:0),{k:1,g:d<0?.95:.8,licz:0});}}else S.box(c-e,c+e,y1,rise-.05,w-e,w+e,m.akc,S.L?'flr':'f',{k:1,licz:0,g:.85});}if(S.L>1)S.walec(c,w,rise-.2,rise,LT*1.6,.2,4,C,{faza:Math.PI/4});")
# ── Warsztat: szedy świecą od środka ──
R("const s=i===1;okno(S,u0+.25+Q*i+.06","const s=false;okno(S,u0+.25+Q*i+.06")
R("S.tri([a,y0,f],[c,y0,f],[c,y1,f],m.skora);S.q([a-.05","S.tri([a,y0,f],[c,y0,f],[c,y1,f],m.skora);const SW=BOG()||i!==Math.floor(zb/2);if(S.L){S.cz('szyba szedu');const n=S.L>1?3:1,x0=a+k*.16,x1=c-.16,t=x=>y0+(x-a)/k*(y1-y0)-.2,kol=[KREM,m.sw,MIOD];for(let j=0;j<n;j++){const p=x0+(x1-x0)*j/n+.04,e=x0+(x1-x0)*(j+1)/n-.04,b=y0+.12;const pt=[[p,b,f+.03],[e,b,f+.03],[e,t(e),f+.03]];if(t(p)>b+.1)pt.push([p,t(p),f+.03]);const q=BOG()&&i===1&&j===1?CYJ:kol[(i+j)%3];S.wach(pt,SW?q:SZK,SW?{k:1,g:[1,.8,.92][(i*2+j)%3]}:{k:4});}if(S.L>1&&SW&&i!==1)czlek(S,c-k*.3,y0+.1,f+.06,1.05);S.cz('szedy');}S.q([a-.05")
R("j===0?m.sw:SZK,j===0?{k:1,g:.5}:{k:4}","SW&&(BOG()||j===0)?[m.sw,KREM,MIOD][j]:SZK,SW&&(BOG()||j===0)?{k:1,g:.85-.15*j}:{k:4}")
# ── Kapsuły: 3 albo 4 z frontu ──
R("const cx=us[q]+B/2,cy=zp(k)+H/2,s=n===3||n===6;","const cx=us[q]+B/2,cy=zp(k)+H/2,s=n===3||n===6||n===5&&globalThis.WAR!=='A';")
R("s=(i*2+j*3+(bok<0?0:1))%7===3||wysun(i,j);","I=bok<0?i:kol-1-i,lit=[[0,Math.max(0,rz-2)],[1,rz-1],[kol-1,0],[kol-1,Math.max(1,rz-2)]],q=lit.findIndex(([x,y])=>x===I&&y===j),s=q>=0&&q<(globalThis.WAR==='A'?3:4)?q+1:0;")
R("s=(i+j*3)%8===1;kaps(","s=0;kaps(")
R("s?m.sw:SZK,s?{k:1,g:.8}:{});if(s)S.swieci++;};","s?[m.sw,KREM,MIOD,ROZ][s-1]:SZK,s?{k:1,g:[1,.9,.8,.9][s-1]}:{});if(s){S.swieci++;if(S.L>1&&s<3){/* ktoś siedzi w kapsule */const w=P(0,0,.07),K=(x,y)=>P(x,y,.07),c=[.05,.04,.06];S.cz('ludzie');S.wach([K(-.3,h/2-.5),K(.42,h/2-.5),K(.36,h/2-.02),K(.14,h/2+.1),K(-.02,h/2+.1),K(-.22,h/2-.02)],c);glowa(S,(x,y)=>K(.06+x,h/2+.27+y),.17,c);}}};")
R("S.wach(Array.from({length:n},(_,i)=>{const z=(i+.5)/n*Math.PI*2;return P(Math.cos(z)*R*1.35","S.wach(Array.from({length:n},(_,i)=>{const z=(i+.5)/n*Math.PI*2,R=s?.74:.6;return P(Math.cos(z)*R*1.35")
R("{bay:2.94,st:H,s:.05}","{bay:2.94,st:H,s:0}")
R("m.skora.map(x=>x*.8),{bay:B,st:H,s:.08,k:S.L?2:2}","m.skora.map(x=>x*.8),{bay:B,st:H,s:0,k:S.L?2:2}")
# ── Nawis: jeden pas okien i szyld, rąbek na załamaniach ──
R("okno(S,a+q*j+.22,a+q*(j+1)-.22,v+1.1,v+1.72,w+.03,m,s);}","const T=i===n-1;okno(S,a+q*j+(T?.08:.22),a+q*(j+1)-(T?.08:.22),v+(T?.75:1.1),v+(T?2.02:1.72),w+.03,s?{sw:[m.sw,KREM,MIOD][(j*2+1)%3]}:m,s,[.95,.75,.86][j%3]);if(T&&s&&(j%2===1))czlek(S,a+q*(j+.35+(j%3)*.15),v+.76,w+.06,1.12);}")
R("s=(i===n-1&&j===1)||(i===1&&j===k-2);","s=i===n-1&&(globalThis.WAR!=='A'||j>=1&&j<=Math.ceil(k*.4));")
R("SZK,{k:4});}S.cz('gzyms');S.box(a,b,v,v+.24","...(i===n-1&&globalThis.WAR!=='A'?[MIOD,{k:1,g:.6}]:[SZK,{k:4}]));}S.cz('gzyms');S.box(a,b,v,v+.24")
R("const a=c-hu(n-1),b=c+hu(n-1),w=F(n-1),V=y(n-1);linia(S,a+.2","const a=c-hu(n-1),b=c+hu(n-1),w=F(n-1),V=y(n-1);if(S.L>1)for(const s of [-1,1]){rabek(S,c+s*(hu(n-1)-.05),V,c+s*(hu(n-1)-.05),V+h,w+.02);S.cz('rąbek');const x=c+s*(up(0)+G/2-.04),X=c+s*(up(vT)+G/2-.04),z=wp(0)+G/2+.03,Z2=wp(vT)+G/2+.03;S.q([x-.035,0,z],[x+.035,0,z],[X+.035,vT,Z2],[X-.035,vT,Z2],ZIMNY,{k:7,g:.34,licz:0});}if(S.L)rabek(S,a,rise-.44,b,rise-.44,w+.07,.4);linia(S,a+.2")
R("okno(S,a+.35,b-.35,v+1.1,v+1.72,w+.03,m,false);if(i===nk-1)okno(S,a+2.4,a+4.4,v+1.1,v+1.72,w+.05,m,true);","{const T=i===nk-1,E=a+.35+(b-a-.7)*(globalThis.WAR==='A'?.45:1);okno(S,a+.35,T?E:b-.35,v+(T?.8:1.1),v+(T?2:1.72),w+.03,m,T,.85);if(T)rabek(S,a,v+hk-.05,b,v+hk-.05,w+.05,.5);}")
# ── Jarzmo: ciche ──
R("m.skora,{bay:1.3,st:h,s:.06});","m.skora,{bay:1.3,st:h,s:0});")
R("yB-.12,yT-.55,m.skora,{bay:1.6,st:h,s:.05});S.okna([a,wb],[a,wf],yB-.12,yT-.55,m.skora,{bay:1.6,st:h,s:.05});","yB-.12,yT-.55,m.skora,{bay:1.6,st:h,s:0});S.okna([a,wb],[a,wf],yB-.12,yT-.55,m.skora,{bay:1.6,st:h,s:0});")
R("linia(S,a,b,yB+.0,wf+.12,m);masztS","linia(S,a,b,yB+.0,wf+.12,m);rabek(S,u0,rise-.06,u1,rise-.06,WYSIEG+.02);lampaPod(S,c,yB-.2,wf-1,LAMPA);masztS")
R("y+h-.4,m.skora,{bay:1.6,st:h-.4,s:.05});S.okna([a,wb],[a,wf],y,y+h-.4,m.skora,{bay:1.6,st:h-.4,s:.05});","y+h-.4,m.skora,{bay:1.6,st:h-.4,s:0});S.okna([a,wb],[a,wf],y,y+h-.4,m.skora,{bay:1.6,st:h-.4,s:0});")
R("(i===1&&j===4)||(i===nn-1&&j===1)","false")
R("linia(S,a,b,yB-.08,wf+.12,m);S.cz('szyb');","linia(S,a,b,yB-.08,wf+.12,m);rabek(S,u0,rise-.06,u1,rise-.06,WYSIEG+.02,.4);for(const z of [-1,1])rabekB(S,(z>0?u1-g/2+.24:u0+g/2-.24)+z*.02,z,w0,WYSIEG,rise-.1,rise-.02);for(const x of [a+.04,b-.04])rabek(S,x,yB,x,yT-.5,wf+.13);for(const x of [u0+.05,u1-.05])rabek(S,x,.2,x,yT-.3,w1+.03,.28);lampaPod(S,c-(b-a)*.22,yB-.37,wf-1.3,LAMPA,1.4,BOG()?.4:.3);S.cz('szyb');")
# ── Akwedukt: latarnia i sala za bocznymi łukami; środkowy zostaje ciemny dla karpia ──
R("const nl=S.L>1?8:S.L?3:2;for(let i=0;i<luki;i++){","""if(S.L)for(let i=0;i<luki;i++){const sr=(luki-1)/2;if(i===Math.floor(sr)||i===Math.ceil(sr))continue;if(S.L<2&&i!==0&&i!==luki-1||globalThis.WAR==='A'&&i>sr)continue;const A=us[i]+f/2,E=us[i+1]-f/2,x=(A+E)/2,R=(E-A)/2,H=Math.min(R,2.95),y=yl-.3-H,w=w1-G-.06;S.cz('sala za łukami');
  if(S.L<2){S.q([A,.3,w],[E,.3,w],[E,y+H*.6,w],[A,y+H*.6,w],hex('#ffb35c'),{k:1,g:.8});continue;}
  const kol=[KREM,hex('#ffb35c'),MIOD],K=4;for(let j=0;j<K;j++){const p=A+(E-A)*j/K+.05,q=A+(E-A)*(j+1)/K-.05,t=z=>y+H*Math.sqrt(Math.max(0,1-((z-x)/R)**2)),o={k:1,g:[.8,1,.9,.72][j]*(i>sr?.62:BOG()?1:.85)};S.wach([[p,.35,w],[q,.35,w],[q,y,w],[p,y,w]],kol[(i+j)%3],o);S.wach([[p,y+.1,w],[q,y+.1,w],[q,Math.max(y+.12,t(q)-.05),w],[p,Math.max(y+.12,t(p)-.05),w]],kol[(i+j+1)%3],{...o,g:o.g*.85});}
  czlek(S,x-.5,.4,w+.04,1.75);czlek(S,x+.35,.4,w+.04,1.6);if(BOG())krzak(S,x+1.3,.4,w+.04,1.5);}
 const nl=S.L>1?8:S.L?3:2;for(let i=0;i<luki;i++){""")
R("for(const w of [w1+1.2,w1+2.4])for","for(const w of [w1+1.9])for")
R("mix(mk,[.25,.05,.15],t),{k:1,g:.62});}","mix(m.akc,[.3,.05,.2],t),{k:1,g:BOG()?1.1:.9});}if(BOG())/* bursztynowy środek witraża */S.wach(Array.from({length:8},(_,i)=>[c+Math.cos(i*Math.PI/4)*q*.42,my+Math.sin(i*Math.PI/4)*q*.42,wL-.1]),MIOD,{k:1,g:1});")
R("mix(mk,[.25,.05,.15],.2),{k:1,g:.55}","m.akc,{k:1,g:.85}")
R("yl,yM,m.skora,{bay:1.6,st:(yM-yl)/2,s:.04});S.okna([u0,w0],[u0,w1],yl,yM,m.skora,{bay:1.6,st:(yM-yl)/2,s:.04});if(S.L>1)S.okna([u1,w0],[u0,w0],yl,yM,m.skora,{bay:2,st:(yM-yl)/2,s:.05});","yl,yM,m.skora,{bay:1.6,st:(yM-yl)/2,s:0});S.okna([u0,w0],[u0,w1],yl,yM,m.skora,{bay:1.6,st:(yM-yl)/2,s:0});if(S.L>1)S.okna([u1,w0],[u0,w0],yl,yM,m.skora,{bay:2,st:(yM-yl)/2,s:0});")
# ── Wodociąg: cichy ──
R("linia(S,P0,P1,v-.14,WYSIEG+.02,m);\n","if(S.L){rabek(S,P0,v-.09,P1,v-.09,WYSIEG+.02,.4);if(S.L>1)for(const z of [-1,1])rabekB(S,(z>0?P1:P0)+z*.02,z,w-R-.3,WYSIEG,v-.13,v-.05);const x=us.length>1?(us.at(-2)+us.at(-1))/2:us[0];lampaPod(S,x,v-.2,WYSIEG-1.6,hex('#ffc27a'),Math.min(1.6,(P1-P0)/3-.06),BOG()?.55:.4);}\n")
R("m.akc,{k:1,g:.95});}});","m.akc,{k:1,g:i===0?(BOG()?.7:.42):.16});if(S.L>1){S.cz('rąbek');/* łuk krawędzi zbiornika od ulicy */const K=(j,y)=>{const z=j/N*Math.PI*2;return [c+Math.cos(z)*(R+.13),y,w-Math.sin(z)*(R+.13)];};for(let j=N/2;j<N;j++)S.q(K(j,yT-.02),K(j+1,yT-.02),K(j+1,yT+.06),K(j,yT+.06),ZIMNY,{k:7,g:.34,licz:0});/* dwa pionowe rąbki po bokach walca */for(const j of [7.35,8.1,12.6,13.35]){const e=.12;S.q(K(j,v+.3),K(j+e,v+.3),K(j+e,yT-.1),K(j,yT-.1),ZIMNY,{k:7,g:.26,licz:0});}}}});")
lataj('typy2.mjs',T)
Z=[]
Q=lambda a,b:Z.append((a,b))
Q("{pal,pol=.8,m=null}={}","{pal,bar=[],pb=0,p=.5,g=.62,pol=.8,m=null}={}")
Q("pali=r(j,i+3)<.5,c=pali?pal[Math.floor(r(i,j)*pal.length)]:[.07,.075,.11]","pali=r(j,i+3)<p,c=pali?(r(j+5,i+11)<pb&&bar.length?bar[(i+j)%bar.length]:pal[Math.floor(r(i,j)*pal.length)]):[.07,.075,.11]")
Q("{k:1,g:.62+.4*r(j,i+7)-(i>2?.18:0),licz:0}","{k:1,g:g*(.78+.25*r(j,i+7))-(i>2?.1:0),licz:0}")
Q("S.wach(z<0?l:l.reverse(),[.07,.075,.11],{k:4});}","S.wach(z<0?l:l.reverse(),p>.8?pal[2]:[.07,.075,.11],p>.8?{k:1,g:.55}:{k:4});}")
Q("[u,v+h-.4],","[u,v+h-.4],") if False else None
Q("st:h,s:.12});for(const b of 'lr')if(!boki","st:h,s:0});for(const b of 'lr')if(!boki")
lataj('zestaw.mjs',Z)
S=[]
P=lambda a,b:S.append((a,b))
P("this.p(q)),x=","this.p(q)),NAD=this.nr??0,x=") if False else None
P("this.uvw.push(uv[i][0],uv[i][1],o.bay??1,o.st??1);","this.uvw.push(uv[i][0],uv[i][1],o.bay??1,o.st??1);this.nad.push(this.nr??0);")
P("this.uvw=[];this.czesc","this.uvw=[];this.nad=[];this.nr=0;this.czesc")
lataj('sklad.mjs',S)
C=[]
P=lambda a,b:C.append((a,b))
P("in vec4 uvw;out vec3 vK","in vec4 uvw;in float nad;out float vD;out vec3 vK")
P("void main(){vK=kol;","void main(){vD=nad;vK=kol;")
P("in vec4 vA,vU,vC;layout","in vec4 vA,vU,vC;in float vD;uniform float maska;layout")
P("float id=vA.y;","float id=vA.y;if(maska>.5){o0=vec4(floor(vD+.5)/10.,0.,0.,1.);o1=vec4(0.);o2=vec4(0.,0.,0.,distance(oko,vP));return;}")
P("if(kd>.5&&kd<1.5){if(noc>.5){e=a*vA.w;}","if(kd>6.5){e=noc>.5?a*vA.w:vec3(0.);}if(kd>.5&&kd<1.5){if(noc>.5){e=a*vA.w*(vD>.5?.5:1.);}")
P("o1=vec4(n*.5+.5,fract(id));","o1=vec4(n*.5+.5,kd>6.5?-1.:fract(id));")
P("uniforms:{noc:{value:1},czern:{value:0},oko","uniforms:{maska:{value:0},noc:{value:1},czern:{value:0},oko")
P("g.setAttribute('uvw',F(S.uvw,4));","g.setAttribute('uvw',F(S.uvw,4));g.setAttribute('nad',F(S.nad,1));")
P("for(const d of DOMY)if(d.id===b.id)zbuduj(Q,d,INF[d.id],L);","for(const d of DOMY)if(d.id===b.id){Q.nr=DOMY.indexOf(d)+1;zbuduj(Q,d,INF[d.id],L);Q.nr=0;}")
P("uniforms:{a:{value:null}","uniforms:{niebo:{value:1},maska:{value:0},a:{value:null}")
P("uniform float noc,czern,gr;float D","uniform float noc,czern,gr,maska,niebo;float D")
P("bool nb=d>50000.;","bool nb=d>50000.;if(maska>.5){o=vec4(nb?0.:c.r,nb?1.:0.,0.,1.);return;}")
P("float q=0.;vec4 N","if(nb)c*=niebo;float q=0.;vec4 N")
P("uniform float noc,czern,gr;float D","uniform float noc,czern,gr;uniform float niebo;float D") if False else None
P("if(d>300.)q*=.0;","if(N.a<-.5)q=0.;if(d>300.)q*=.0;")
P("m.uniforms.noc.value=noc;","m.uniforms.noc.value=noc;m.uniforms.maska.value=kon.uniforms.maska.value=k.maska?1:0;kon.uniforms.niebo.value=k.niebo??1;")
P("tk.width=512;","tk.width=512;",)
lataj('scena.js',C)
r=open('../szkic2/rys.mjs').read()
r=r.replace("../kadry2","../kadry3").replace("window.LOD=l;}","window.LOD=l;}").replace("await p.addScriptTag","await p.evaluate(w=>{window.WAR=w;},process.env.WAR??'B');await p.addScriptTag")
r=r.replace("p.setDefaultTimeout(110000)","p.setDefaultTimeout(600000)")
open('rys.mjs','w').write(r)
l=open('../szkic2/licz2.mjs').read();open('licz2.mjs','w').write("globalThis.WAR=process.env.WAR??'B';\n"+l)
