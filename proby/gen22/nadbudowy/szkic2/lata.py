s=open('typy2.mjs').read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1,('BRAK',a[:90]); s=s.replace(a,b) if n==0 else s.replace(a,b,n)
# pomocnicze
R("const plyta=(S","""/** Cokół: pełna ciemna bryła na dachu, liczy się jako warstwa stojąca na dachu. */
const cokol=(S,u0,u1,v,w0,w1,b='flr')=>{S.cz('cokół');S.box(u0,u1,0,v,w0,w1,C,b);S.warstwa(u0,u1,w0,w1,0,v);};
/** Tani maszt i tania belka (przód i boki) dla wersji średniej. */
const masztS=(S,u,w,v,h)=>{S.cz('maszt');S.tag='maszt';S.q([u-.08,v,w],[u+.08,v,w],[u+.08,v+h,w],[u-.08,v+h,w],C);S.tag='';};
const bel3=(S,n,p,q,g,m)=>S.nos(n,()=>{const a=g/2,P=(x,i,j)=>[x[0]+i*a,x[1]+(j>0?0:0),x[2]+j*a];S.q(P(p,-1,1),P(p,1,1),P(q,1,1),P(q,-1,1),m.stal);S.q(P(p,1,1),P(p,1,-1),P(q,1,-1),P(q,1,1),m.stal);S.q(P(p,-1,-1),P(p,-1,1),P(q,-1,1),P(q,-1,-1),m.stal);});
const plyta=(S""")
R("const laczniki=(S,m,{u,w,v,ku=1,rura=null,klima=[]})=>{if(S.L<2)return;S.cz('schody');const l=v*1.15;for","const laczniki=(S,m,{u,w,v,ku=1,rura=null,klima=[],drabina=false})=>{if(S.L<2)return;S.cz('schody');const l=v*1.15;if(drabina){for(const d of [-.2,.2])S.box(u+d-.03,u+d+.03,0,v+.9,w,w+.05,m.stal,'fblr');for(let y=.3;y<v;y+=.4)S.box(u-.2,u+.2,y,y+.04,w,w+.04,m.stal,'ft');}else{for")
R("w-.34,w+.34,m.stal,'tf');}\n","w-.34,w+.34,m.stal,'tf');}}\n")
R("S.nbox('cokół',u0+.3,u1-.3,0,v-.18,-W+.4,z-.4,C,S.L?'flr':'f')","cokol(S,u0+.3,u1-.3,v-.18,-W+.4,z-.4,S.L?'flr':'f')")
R("plyta(S,u0-.3,u1+.3,-W,.35,v,m,.18,S.L?'ftd':'f')","plyta(S,u0,u1,-W+.4,.35,v,m,.18,S.L?'ftd':'f')");R("linia(S,u0-.3,u1+.3,v-.16,.37,m);S.warstwa","linia(S,u0,u1,v-.16,.37,m);S.warstwa")
R("S.warstwa(u0,u1,-W,z,v,V);S.cz('ściana');S.okna([u0,z]","S.warstwa(u0,u1,-W+.4,z,v,V);S.cz('ściana');S.okna([u0,z]")
R("plyta(S,u0-.1,u1+.1,-W,-.75,V+.16,m,.16)","plyta(S,u0,u1,-W,-.75,V+.16,m,.16)")
R("{u:u0-.6-1.1,w:-3.6,v,ku:1,","{u:u0-.55,w:-3.6,v,drabina:true,")
# gołębnik
R("if(S.L===0)S.nbox('noga',c-e,c+e,0,v-.2,w-e,w+e,C,'flr');","if(S.L===0)cokol(S,c-e,c+e,v-.2,w-e,w+e);")
R("plyta(S,c-o,c+o,w-o,w+o,v,m,.2,S.L?'flrtd':'flrt')","plyta(S,c-o,c+o,w-o,w+o,v,m,.2,S.L?'flrtd':'ft')")
R("S.box(c-.35,c+.35,y1,rise-.05,w-.35,w+.35,m.akc,S.L?'flr':'f',{k:1,licz:0,g:.6});S.walec(c,w,rise-.05,rise,.5,.45,4,C,{faza:Math.PI/4});","S.box(c-.35,c+.35,y1,rise-.05,w-.35,w+.35,m.akc,S.L?'flr':'f',{k:1,licz:0,g:.6});if(S.L>1)S.walec(c,w,rise-.05,rise,.5,.45,4,C,{faza:Math.PI/4});")
R("if(S.L)Z.maszt(S,c,w,rise-.1,S.L>1?3:2.6);","if(S.L>1)Z.maszt(S,c,w,rise-.1,3);else if(S.L)masztS(S,c,w,rise-.1,2.6);")
R("{u:c-o-v*1.15+.1,w:w-1,v,ku:1,","{u:c-o-.35,w:w-.6,v,drabina:true,")
# warsztat
R("else{S.nbox('cokół',u0+.3,u1-.3,0,v,-W+.3,f-.3,C,'flr');}","else cokol(S,u0+.3,u1-.3,v-.05,-W+.3,f-.3,S.L?'flr':'f');")
R("for(const u of S.L>1?ax:[u0,(u0+u1)/2,u1])","for(const u of S.L>1?ax:r(u0,u1,Math.ceil((u1-u0)/3.2)))")
R("for(const w of S.L>1?[f-.15,-W/2,-W+.3]:[f-.15,-W+.3])slup(S,x,w,0,v-.3,m,.24,S.L>1?'fblr':'flr');rygiel(S,x,v-.05,-W,f,m,.25);","for(const w of S.L>1?[f-.15,-W/2,-W+.3]:[f-.15,-W+.3])slup(S,x,w,0,v-.3,m,.24,S.L>1?'fblr':w>-3?'flr':'f');rygiel(S,x,v-.05,-W,f,m,.25,.24,S.L>1?'lrdf':'lr');")
R("const s=i===1;okno(S,u0+.25+Q*i+.06","if(!S.L&&i%2)continue;const s=i===1;okno(S,u0+.25+Q*i+.06")
R(" Z.komin(S,u0+.55,-3.2,y0-.5,rise-.02,.28,C);if(S.L>1)"," if(S.L)Z.komin(S,u0+.55,-3.2,y0-.5,rise-.02,.28,C);if(S.L>1)")
R("mix(m.stal,C,.5));S.q([c,y0,f],[c,y0,-W],[c,y1,-W],[c,y1,f],C);","mix(m.stal,C,.5));if(S.L||i===zb-1)S.q([c,y0,f],[c,y0,-W],[c,y1,-W],[c,y1,f],C);")
R("m.stal);if(S.L>1){S.box(c-.28","m.stal);if(S.L>1){S.box(c-.28")
R("{u:u1+.15-1.6,w:-.75,v:Math.min(v,1),ku:1,","{u:u1-1.2,w:-W-.0+.0,v:0.9,drabina:true,")
# jarzmo
R("const pw=S.L>1?[wf-.35,-2.4,-5.4,wb+.5]:S.L?[wf-.35,-3.6,wb+.5]:[];","const pw=S.L?r(wf-.35,wb+.5,Math.ceil((wf-wb-.85)/3.15)):[];")
i=s.index(" // dźwigary wysunięte");j=s.index(" // blok na prętach")
s=s[:i]+""" // dźwigary wysunięte nad ulicę, poprzecznice, kratownica czołowa
 for(const u of [u0+g/2,u1-g/2]){if(S.L<2){S.nbox('dźwigar',u-.24,u+.24,yT-.24,rise-.02,w0,WYSIEG,m.stal,S.L?'flrd':u<c?'fl':'fr');if(S.L)S.nplyta('zastrzał',[[u,yT-.24,w1],[u,yT-2.6,w1],[u,yT-.24,WYSIEG-.2]],m.stal);continue;}
  for(const v of [yT,rise-.26])S.nbox('dźwigar',u-.24,u+.24,v-.24,v+.24,w0,WYSIEG,m.stal,'flrtd');const k=4;for(let i=0;i<k;i++)S.nbelka('kratownica',[u,i%2?rise-.4:yT+.1,WYSIEG-.2-(WYSIEG-w0-.3)*i/k],[u,i%2?yT+.1:rise-.4,WYSIEG-.2-(WYSIEG-w0-.3)*(i+1)/k],.2,.2,m.stal);S.nbelka('zastrzał',[u,yT-3,w1-.1],[u,yT-.15,WYSIEG-.25],.26,.26,m.stal);}
 for(const w of pw)S.nbox('poprzecznica',u0+.2,u1-.2,yT-.24,yT+.2,w-.14,w+.14,m.stal,S.L>1?'fbtd':'d');
 if(S.L>1){const k=4,q=(u1-u0)/k;S.nbox('kratownica',u0,u1,rise-.5,rise-.02,WYSIEG-.3,WYSIEG,m.stal,'fbtd');for(let i=0;i<k;i++)S.nbelka('kratownica',[u0+q*i+(i%2?0:.3),i%2?rise-.4:yT+.1,WYSIEG-.18],[u0+q*(i+1)-(i===k-1?.3:0),i%2?yT+.1:rise-.4,WYSIEG-.18],.2,.2,m.stal);}
 else{S.nbox('kratownica',u0,u1,rise-.4,rise-.02,WYSIEG-.3,WYSIEG,m.stal,S.L?'fbtd':'f');if(S.L)for(const [A,B] of [[[u0+.3,yT],[c,rise-.3]],[[c,rise-.3],[u1-.3,yT]]])S.nplyta('kratownica',[[A[0],A[1]-.13,WYSIEG-.18],[B[0],B[1]-.13,WYSIEG-.18],[B[0],B[1]+.13,WYSIEG-.18],[A[0],A[1]+.13,WYSIEG-.18]],m.stal);}
"""+s[j:]
R("S.L>1?'fblr':'f'+(u<c?'l':'r'));S.nbox('belka podwozia',a-.25,b+.25,yB-.36,yB-.12,w-.16,w+.16,m.stal,S.L>1?'fbd':'fd');}","S.L>1?'fblr':'f');S.nbox('belka podwozia',a-.25,b+.25,yB-.36,yB-.12,w-.16,w+.16,m.stal,S.L>1?'fbd':'fd');}")
R("Z.maszt(S,u0+.4,w0+.4,rise-.05,5);return;}","masztS(S,u0+.4,w0+.4,rise-.05,5);return;}")
R("i<Math.min(nn,4);i++)S.box(a-.1","i<Math.min(nn,3);i++)S.box(a-.1")
R("m.stal,S.L?'fblr':'flr');if(S.L>1){S.cz('stopa')","m.stal,S.L>1?'fblr':S.L?(w>-2?'flr':'fl'):w>-2?'flr':'f');if(S.L>1){S.cz('stopa')")
R("rura:[c-.4,wb+2.2,yB-.2],","rura:[c-.4,wb+2.2,Math.max(1,yB-.4)],");R("{u:c-3.2,w:wb+1.1,v:1.6,ku:1,","{u:c-1.3,w:wb+1.1,v:1.6,drabina:true,")
# nawis: średnia i daleka osobno
i=s.index("export const nawis=");i=s.index("const n=Math.round(rise/3),v0=1",i)
R(" S.nbox('cokół',c-hu0+.35,c+hu0-.35,0,v0,W+.4,F(0)-.35,C,'flr');const G"," cokol(S,c-hu0+.35,c+hu0-.35,v0,W+.4,F(0)-.35);const G")
j=s.index(" for(const k of ks)S.nbelka('zastrzał',[c+k*up(.0)")
s=s[:j]+""" if(S.L<2){const nk=S.L?n:3,hk=h*n/nk,iF=i=>i*(n-1)/(nk-1);
  for(let i=0;i<nk;i++){const a=c-hu(iF(i)),b=c+hu(iF(i)),v=v0+hk*i,w=F(iF(i));S.warstwa(a,b,W,w,v,v+hk);S.cz('ściana');S.box(a,b,v,v+hk,W,w,m.skora,i===nk-1?'flrdt':'flrd');if(S.L){S.cz('okna w pasie');okno(S,a+.35,b-.35,v+1.1,v+1.72,w+.03,m,false);if(i===nk-1)okno(S,a+2.4,a+4.4,v+1.1,v+1.72,w+.05,m,true);
   if(i)S.nos('podciąg',()=>{const D=(x0,x1,z0,z1)=>S.q([x0,v-.06,z0],[x1,v-.06,z0],[x1,v-.06,z1],[x0,v-.06,z1],m.stal);D(a+.1,b-.1,w-.42,w-.14);D(a+.14,a+.42,W+.2,w-.4);D(b-.42,b-.14,W+.2,w-.4);});}}
  for(const k of S.L?[-1,-sr,sr,1]:[-1,0,1]){const p=[c+k*up(0),0,wp(0)],q=[c+k*up(vT),vT,wp(vT)];if(S.L)bel3(S,'zastrzał',p,q,G,m);else{S.cz('zastrzał');S.q([p[0]-.2,p[1],p[2]+.2],[p[0]+.2,p[1],p[2]+.2],[q[0]+.2,q[1],q[2]+.2],[q[0]-.2,q[1],q[2]+.2],m.stal);}}
  if(S.L){for(const s of [-1,1])bel3(S,'zastrzał boczny',[c+s*up(0),0,W+1.2],[c+s*up(vT),vT,W+1.2],.32,m);linia(S,c-hu(n-1)+.2,c+hu(n-1)-.2,y(n-1)+.04,F(n-1)+.06,m);masztS(S,c-HU*.6,W+3,rise-.4,4);}return;}
"""+s[j:]
# akwedukt: taniej w średniej i dalekiej
R(" for(const u of us)for(const w of [w1-G/2,w0+G/2])S.nbox('filar',u-f/2,u+f/2,0,yl,w-G/2,w+G/2,m.skora,S.L?'fblr':'flr');"," us.forEach((u,i)=>{const kr=i===0||i===luki;for(const w of [w1-G/2,w0+G/2]){if(S.L<2&&w<w1-G&&(!kr||!S.L))continue;const gl=S.L===0&&kr?w0:w-G/2;S.nbox('filar',u-f/2,u+f/2,0,yl,gl,w+G/2,m.skora,S.L>1?'fblr':w<w1-G?(i?'fr':'fl'):S.L?'flr':i===0?'fl':i===luki?'fr':'flr');}});")
R("const nl=S.L>1?8:S.L?4:2;","const nl=S.L>1?8:S.L?3:2;");R("-w1+G,-w0-G,S.L>1?8:4));","-w1+G,-w0-G,S.L>1?8:2));")
R("for(const w of S.L>1?[w0+2.9,w1-2.9]:[(w0+w1)/2])S.nbox('rygiel',u0+.1,u1-.1,yl-.5,yl,w-.2,w+.2,ciemny(m.skora),'d'+(S.L>1?'fb':''));}","if(S.L>1)for(const w of r(w0,w1,Math.ceil((w1-w0)/2.9)).slice(1,-1))S.nbox('rygiel',u0+.05,u1-.05,yl-.5,yl,w-.2,w+.2,ciemny(m.skora),'dfb');else for(const w of r(w0+.15,w1,Math.ceil((w1-w0)/3)).slice(0,-1))S.nos('rygiel',()=>S.q([u0,yl-.08,w-.2],[u1,yl-.08,w-.2],[u1,yl-.08,w+.2],[u0,yl-.08,w+.2],ciemny(m.skora)));}")
R("S.box(u0,u1,yl,yM,w0,w1,m.skora,S.L>1?'ftd':S.L?'fdt':'ft');","S.box(u0,u1,yl,yM,w0,w1,m.skora,S.L>1?'ftd':S.L?'fdt':'ft');")
R("m.stal,S.L>1?'flrtd':S.L?'fd':'f');if(S.L>1)S.box(u0,u1,yl-.05","m.stal,S.L>1?'flrtd':'f');if(S.L>1)S.box(u0,u1,yl-.05")
R("w1,wL-.15,m.stal,'flrd');S.nbelka('wielki wspornik',[c+s*s2,Math.max(3.2,vs-4),w1-.05],[c+s*s2,vs-.3,wL-.5],S.L>1?.4:.36,S.L>1?.55:.4,m.stal);","w1,wL-.15,m.stal,S.L>1?'flrd':s<0?'l':'r');const wa=[c+s*s2,Math.max(3.2,vs-4),w1-.05],wz=[c+s*s2,vs-.3,wL-.5];if(S.L>1)S.nbelka('wielki wspornik',wa,wz,.4,.55,m.stal);else bel3(S,'wielki wspornik',wa,wz,.4,m);")
R("S.box(u-.35,u+.35,yM,yM+1.1,w-.35,w+.35,m.skora,S.L>1?'fblr':'flr');S.walec(u,w,yM+1.1,yM+2.5,.55,0,4,m.stal,{faza:Math.PI/4});","if(S.L>1)S.box(u-.35,u+.35,yM,yM+1.1,w-.35,w+.35,m.skora,'fblr');S.walec(u,w,yM+(S.L>1?1.1:0),yM+2.5,.55,0,4,m.stal,{faza:Math.PI/4});")
R("for(let i=0;i<4;i++)okno(S,c-hd+.3+i*(hd*2-.5)/4","if(S.L>1)for(let i=0;i<4;i++)okno(S,c-hd+.3+i*(hd*2-.5)/4")
R("if(S.L){Z.maszt(S,u0+1.6,w1-.6,yM,S.L>1?7:6);if(S.L>1)Z.maszt","if(S.L===1)masztS(S,u0+1.6,w1-.6,yM,6);if(S.L>1){Z.maszt(S,u0+1.6,w1-.6,yM,7);Z.maszt")
R("{u:us[1]+f/2+1.1,w:w0+3.4,v:1.9,ku:1,","{u:us[1]+f/2+.5,w:w0+3.4,v:yl-1,drabina:true,")
# wodociąg
R("for(const b of S.L===0?[]:[1,-1])slup(S,c+a*e,w+b*e,0,v-.4,m,S.L>1?.3:.28,S.L>1?'fblr':b>0?'flr':'l');\n if(S.L===0)for(const c of us)S.nbox('nogi',c-e,c+e,0,v,w-e,w+e,C,'flr');","for(const b of S.L===0?[]:[1,-1])slup(S,c+a*e,w+b*e,0,S.L>1?v-.4:v-.2,m,S.L>1?.3:.32,S.L>1?'fblr':b>0?(a<0?'fl':'fr'):'f');\n if(S.L===0)cokol(S,us[0]-e,us.at(-1)+e,v,w-e,w+e);")
R("j<(S.L>1?pi:Math.min(pi,2));j++","j<(S.L>1?pi:1);j++");R("y1=.1+(v-.5)*(j+1)/pi;S.L>1?","y1=S.L>1?.1+(v-.5)*(j+1)/pi:v-.4;S.L>1?")
R(":S.plyta2([[c-e,y0,w+e],[c-e+.2,y0,w+e],[c+e,y1,w+e],[c+e-.2,y1,w+e]],m.stal);}",":S.q([c-e,y0,w+e],[c-e+.25,y0,w+e],[c+e,y1,w+e],[c+e-.25,y1,w+e],m.stal);}")
R("{rygiel(S,c+a*e,v-.18,w-R-.3,WYSIEG-.05,m,.28,.26,S.L>1?'flrd':'fd');","{if(S.L>1)rygiel(S,c+a*e,v-.18,w-R-.3,WYSIEG-.05,m,.28,.26,'flrd');else S.nos('rygiel',()=>S.q([c+a*e-.14,v-.24,w-R-.3],[c+a*e+.14,v-.24,w-R-.3],[c+a*e+.14,v-.24,WYSIEG-.05],[c+a*e-.14,v-.24,WYSIEG-.05],m.stal));")
R("m,.18,S.L>1?'fblrtd':S.L?'flrtd':'ft');linia(S,P0","m,.18,S.L>1?'fblrtd':S.L?'ftd':'ft');linia(S,P0")
R("m.stal);S.q([P1,v+.85,WYSIEG-.05],[P0,v+.85,WYSIEG-.05],[P0,v+.97,WYSIEG-.05],[P1,v+.97,WYSIEG-.05],m.stal);}","m.stal);}")
R("const N=S.L>1?14:S.L?(n>2?6:8):6;","const N=S.L>1?14:S.L?(n>2?6:n>1?8:12):5;")
R(" if(S.L)Z.maszt(S,P1-.35,w-R-.1,v,S.L>1?rise-v+3:rise-v+2);"," if(S.L>1)Z.maszt(S,P1-.35,w-R-.1,v,rise-v+3);else if(S.L)masztS(S,P1-.35,w-R-.1,v,rise-v+2);")
R("{u:us[0]-e-.3,w:w-R-.9,v:v,ku:1,","{u:us[0]+e+.5,w:w-e+.1,v:v-.9,drabina:true,")
# taras daleki
R("rise-.22,rise,B-.2,A+.2,m.stal,'flrtd');if(S.L){S.cz('zieleń')","rise-.22,rise,B-.2,A+.2,m.stal,S.L?'flrtd':'ft');if(S.L){S.cz('zieleń')")
# kapsuły: osobna wersja średnia i daleka
R(" // regał: słupy od dachu"," if(S.L<2){kapsulyM(S,m,{g0,g1,us,kol,B,rz,v,H,KD,w1,bok,rise});return;}\n // regał: słupy od dachu")
R("export const kapsuly=","""const kapsulyM=(S,m,{g0,g1,us,kol,B,rz,v,H,KD,w1,bok,rise})=>{const zp=j=>v+H*j,sz=m.skora.map(x=>x*.75),dol=rz>3?Math.ceil(rz*.55):1,gr=rz===1?[[0,1]]:rz===2?[[0,1],[1,2]]:[[0,dol],[dol,rz-1],[rz-1,rz]].filter(([a,b])=>b>a),f=w1-.1;cokol(S,g0+.2,g1-.2,v,KD[0]+.3,w1-.3,'f');
 for(const [a,b] of gr){const top=b===rz,A=top&&bok<0?us[1]:g0+.1,E=top&&bok>0?us.at(-2):g1-.1,e=KD[a],y0=zp(a),y1=b===rz?rise-.25:zp(b);S.warstwa(A,E,a?e:Math.max(e,KD[0]+.3),w1-.3,y0,y1);S.cz('ściana');const o={bay:B,st:H,s:S.L?.04:.1};S.okna([A,f],[E,f],y0,y1,sz,o);bok<0?S.okna([A,e],[A,f],y0,y1,sz,o):S.okna([E,f],[E,e],y0,y1,sz,o);S.box(A,E,y0,y1,e,f,sz,(bok<0?'r':'l')+'t'+(S.L?'b':''));}
 const j=Math.max(0,rz-2),i=bok<0?0:kol-1,x0=us[i]+.14,x1=us[i+1]-.14,V=zp(j);S.cz('kapsuła');S.box(x0,x1,V,zp(j+1)-.2,f,w1+.98,m.skora,'flr'+(S.L?'td':''));S.cz('okno kapsuły');okno(S,x0+.5,x1-.5,V+.6,V+H-.9,w1+1.0,m,true);
 if(!S.L)return;for(const x of [x0+.3,x1-.3])S.nbox('rygiel',x-.1,x+.1,V-.3,V-.05,f-.2,w1+.95,m.stal,'lr');S.warstwa(x0,x1,w1-1,w1+.98,V,V+H-.2);
 S.cz('regał');for(const u of kol<4?us:[us[0],us[1],us.at(-2),us.at(-1)])S.nbox('słup',u-.1,u+.1,0,rise-.02,w1-.1,w1+.1,m.stal,u<(g0+g1)/2?'fr':'fl');S.cz('półka');for(let k=1;k<=rz;k++)S.q([g0,zp(k)-.16,.0],[g1,zp(k)-.16,.0],[g1,zp(k),.0],[g0,zp(k),.0],m.stal);
 S.cz('okno kapsuły');let n=0;for(let k=rz-1;k>=0;k--)for(let q=0;q<kol;q++){if(n>=7||k===j&&q===i||k===rz-1&&q===i)continue;n++;const cx=us[q]+B/2,cy=zp(k)+H/2,s=n===3||n===6;S.wach(Array.from({length:6},(_,z)=>[cx+Math.cos((z+.5)*Math.PI/3)*.95,cy+Math.sin((z+.5)*Math.PI/3)*.72,.03]),s?m.sw:SZK,s?{k:1,g:.8}:{});}
 linia(S,bok<0?us[1]:us[0],bok<0?us.at(-1):us.at(-2),rise-.3,.03,m);masztS(S,bok<0?g1-1.6:g0+1.6,-3.6,rise-.25,3.6);};
export const kapsuly=""")
R(" S.nbox('cokół',g0+.2,g1-.2,0,v-.16,KD[0]+.3,w1-.3,C,'flr');"," cokol(S,g0+.2,g1-.2,v-.16,KD[0]+.0,w1-.3);")
R("klima:[[us[bok<0?1:0]+.6,rise-.36,-1.2]]});};","klima:[[us[bok<0?1:0]+.6,v+H*(rz-1),KD[rz-1]-1.2>KD[Math.max(0,rz-2)]?KD[rz-1]-.5:-2]]});};")
open('typy2.mjs','w').write(s)
