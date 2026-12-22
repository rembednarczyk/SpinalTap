"""A. Ostatni kurs: skórzana kurtka kurierska, koszula, proste spodnie, buty za kostkę."""
from kroj import *
POM='#f0641e';GRAN='#23235a';BIEL='#e9e6df'
def buduj():
    F,g=pola();X,Y,Z=g;C=closed(F,.06)
    # --- pole kurtki ---
    cx=lambda y:0*y
    tz=curve((.78,.0),(.90,-.006),(1.0,-.020),(1.10,-.022),(1.2,-.010),(1.3,.008))
    tr=tubeY(X,Y,Z,cx,tz,curve((.86,.150),(.90,.149),(.95,.138),(1.03,.121),(1.10,.121),(1.18,.130),(1.24,.128),(1.32,.10)),curve((.86,.094),(.92,.100),(1.02,.107),(1.12,.115),(1.18,.115),(1.25,.088),(1.32,.055)),curve((.86,.098),(.92,.092),(1.0,.072),(1.10,.073),(1.2,.076),(1.32,.058)),2.4)
    tr=smax(tr,Y-1.262,.03)
    def fr(x,p):
        a=np.abs(x);inn=.5-.5*np.cos(p) # 1 na spodzie rękawa
        z=lambda t:np.abs(((t)%1)*2-1)**1.5
        return .0052*np.exp(-((a-.335)/.032)**2)*z((a+.012*np.cos(p))/.026)*(.25+.75*inn)+.0045*np.exp(-((a-.478)/.030)**2)*z((a+.008*np.sin(p))/.021)
    sl=rekaw(g,curve((.10,.049),(.14,.0505),(.20,.0460),(.33,.0415),(.45,.0400),(.50,.0385),(.51,.0375)),x0=.10,fald=fr)
    J=smin(smin(C-.008,tr,.02),sl,.018)
    # dekolt: przód V, tył nisko pod portami
    Vp=inpoly([(-.052,1.36),(-.050,1.300),(-.036,1.255),(-.008,1.180),(0,1.172),(.008,1.180),(.036,1.255),(.050,1.300),(.052,1.36)])
    szyja=lambda P:np.where(np.abs(P[:,0])<.075,P[:,1]-(1.322+.20*(P[:,2]-.02)),-.05) # płaszczyzna nad barkami
    def otw(P):
        r=np.hypot(P[:,0]/.056,(P[:,2]-.018)/.050);wal=np.where(P[:,1]>1.27+.034*ss(.0,.03,P[:,2]),(1-r)*.05,-.05);v=np.where(P[:,2]<.012,-Vp(P[:,0],P[:,1]),-.05);return np.maximum(wal,v)
    HEM=.882;cuts=[lambda P:HEM-P[:,1],lambda P:np.abs(P[:,0])-.507,szyja,otw]
    zam=lambda P:np.where(P[:,2]<0,.0018-np.abs(P[:,0]),-1.) # rozcięcie zamka poniżej V
    pt=Gora(GRAN);f,b=pt.f,pt.b;CZ=hx('#121230');JA=hx('#43438a');SZ=hx('#c9c2b0');M=hx('#8f97a6')
    # przód
    f.c.poly([(-.0075,.80),(-.0075,1.19),(.0075,1.19),(.0075,.80)],CZ,sm=False);f.c.line([(0,.80),(0,1.19)],.0032,M,sm=False);f.c.dash([(0,.80),(0,1.19)],.0050,hx('#5a6070'),.0022,.0024)
    for s in(-1,1):
        f.c.line([(s*.0100,.80),(s*.0100,1.18)],.0024,hx(POM),sm=False)
        f.c.line([(s*.118,1.262),(s*.09,1.235),(s*.055,1.222),(s*.030,1.226)],.0016,CZ);f.c.dash([(s*.118,1.257),(s*.09,1.230),(s*.055,1.217),(s*.030,1.221)],.0010,JA,.005,.003)
        f.c.line([(s*.088,1.232),(s*.080,1.12),(s*.084,1.0),(s*.092,.835)],.0016,CZ)
        f.c.line([(s*.070,1.02),(s*.108,.935)],.0062,CZ,sm=False);f.c.line([(s*.070,1.02),(s*.108,.935)],.0022,M,sm=False)
        f.fald([(s*.125,1.20),(s*.10,1.185),(s*.070,1.178)],.013,(1,0));f.fald([(s*.128,1.165),(s*.105,1.150),(s*.088,1.148)],.010,(1,0));f.fald([(s*.14,1.03),(s*.10,1.018),(s*.055,1.028)],.012,(1,0));f.fald([(s*.14,1.075),(s*.112,1.062),(s*.085,1.066)],.009,(1,0));f.fald([(s*.02,.985),(s*.050,.965),(s*.095,.972)],.009,(0,0))
    f.fald([(-.13,.905),(-.09,.892),(-.045,.898)],.009,(1,0));f.fald([(.135,.90),(.10,.885),(.06,.888)],.010,(1,0))
    DK=hx('#191942')
    for s in(-1,1):
        f.c.poly([(s*.128,1.36),(s*.128,1.262),(s*.09,1.235),(s*.055,1.222),(s*.030,1.226),(s*.030,1.36)],DK,sm=False);f.c.poly([(s*.150,1.19),(s*.086,1.18),(s*.080,1.12),(s*.084,1.0),(s*.092,.86),(s*.170,.86)],DK,sm=False)
        f.c.line([(s*.118,1.262),(s*.09,1.235),(s*.055,1.222),(s*.030,1.226)],.0016,CZ);f.c.dash([(s*.118,1.257),(s*.09,1.230),(s*.055,1.217),(s*.030,1.221)],.0010,JA,.005,.003);f.c.line([(s*.088,1.232),(s*.080,1.12),(s*.084,1.0),(s*.092,.86)],.0016,CZ)
    blysk(f,[([(-.106,1.292),(-.112,1.270),(-.104,1.250)],.010,1),([(.072,1.150),(.060,1.135),(.044,1.132)],.008,1),([(-.066,1.200),(-.052,1.190),(-.036,1.192)],.006,0),([(-.070,1.075),(-.060,1.055),(-.045,1.052)],.006,0),([(.060,.925),(.045,.915),(.026,.918)],.006,0),([(-.103,1.10),(-.107,1.05),(-.101,1.0)],.006,1)])
    # otarcie od pasa bezpieczeństwa: lewy bark -> prawe biodro
    p0,p1=np.array([-.098,1.225]),np.array([.108,.90]);d=(p1-p0)/np.linalg.norm(p1-p0);n=np.array([-d[1],d[0]]);R=np.random.default_rng(7);q=lambda t,o:tuple(p0+(p1-p0)*t+n*o)
    for t0,t1,o0,w0 in((.02,.22,-.004,.026),(.30,.47,.004,.020),(.62,.86,-.002,.024)): f.c.poly([q(t,o0-w0/2+R.uniform(-.006,.003)) for t in np.linspace(t0,t1,9)]+[q(t,o0+w0/2+R.uniform(-.003,.006)) for t in np.linspace(t1,t0,9)],hx('#33336c'),sm=False)
    for i in range(46): t=R.uniform(0,.93);o=R.uniform(-.017,.017);l=R.uniform(.02,.08);f.c.line([q(t,o),q(t+l/2,o+R.uniform(-.001,.001)),q(t+l,o)],R.uniform(.0010,.0026),hx('#5a5a96') if i%4 else hx('#8c8aae'),taper=(0,0))
    # tył
    b.c.line([(-.124,1.206),(0,1.192),(.124,1.206)],.0016,CZ);b.c.line([(-.124,1.262),(0,1.252),(.124,1.262)],.0001,CZ)
    for s in(-1,1):
        b.c.line([(s*.076,1.197),(s*.074,1.05),(s*.082,.835)],.0016,CZ);b.fald([(s*.125,1.172),(s*.098,1.150),(s*.060,1.146)],.013,(1,0));b.fald([(s*.130,1.120),(s*.105,1.095),(s*.080,1.090)],.010,(1,0));b.fald([(s*.135,1.025),(s*.09,1.004),(s*.035,1.010)],.013,(1,0));b.fald([(s*.135,.985),(s*.10,.962),(s*.060,.958)],.011,(1,0))
    b.fald([(-.03,.985),(0,.978),(.045,.990)],.008);b.fald([(-.06,.90),(-.02,.892),(.03,.897)],.007)
    for s in(-1,1): b.c.poly([(s*.150,1.20),(s*.076,1.197),(s*.074,1.05),(s*.082,.86),(s*.170,.86)],DK,sm=False);b.c.line([(s*.076,1.197),(s*.074,1.05),(s*.082,.86)],.0016,CZ)
    b.c.line([(-.124,1.206),(0,1.192),(.124,1.206)],.0018,CZ);blysk(b,[([(-.055,1.045),(-.035,1.030),(-.010,1.032)],.007,1),([(.060,1.150),(.045,1.140),(.030,1.142)],.006,0),([(.050,.925),(.030,.915),(.010,.919)],.006,0),([(.100,1.10),(.106,1.05),(.100,1.0)],.006,1)])
    # rękawy
    for k in(-1,1):
        r=pt.r[k];c=r.c
        c.line([(.10,.030),(.33,.030),(.505,.024)],.0014,CZ);c.line([(.10,-.075),(.33,-.078),(.505,-.070)],.0014,CZ)
        for x,w,a,e in((.150,.012,-.13,-.05),(.158,.010,.13,.06),(.305,.011,-.135,-.03),(.322,.010,.14,.03),(.345,.012,-.13,-.02),(.362,.009,.135,.05),(.300,.008,.13,.07),(.470,.007,-.13,-.02),(.483,.007,.13,.0),(.462,.006,.13,.04)): r.fald([(x,a),(x+.008,(a+e)/2),(x-.004,e)],w,(1,0))
        c.line([(.200,-.145),(.200,.145)],.0205,hx(POM),sm=False);c.line([(.2110,-.145),(.2110,.145)],.0012,hx('#a83f10'),sm=False);c.line([(.1890,-.145),(.1890,.145)],.0012,hx('#a83f10'),sm=False)
        blysk(r,[([(.135,-.020),(.155,-.028),(.182,-.022)],.010,1),([(.225,-.030),(.265,-.040),(.315,-.030)],.009,1),([(.365,-.050),(.400,-.060),(.440,-.048)],.007,0),([(.225,.048),(.255,.056),(.300,.046)],.007,1),([(.375,.030),(.41,.036),(.45,.028)],.006,0)]);c.line([(.488,-.145),(.488,.145)],.0014,CZ,sm=False);c.line([(.455,.055),(.507,.055)],.0045,CZ,sm=False);c.line([(.455,.055),(.507,.055)],.0018,M,sm=False)
        c.poly([(.318,.045),(.350,.050),(.356,.075),(.338,.092),(.316,.080)],hx('#30306a'))
    c=pt.r[-1].c # lewy rękaw: cięcia szkłem, zszyte
    for (x0,w0,x1,w1) in((.245,-.045,.288,-.012),(.268,-.060,.312,-.026),(.385,-.040,.425,-.052),(.400,-.018,.440,-.030),(.372,.004,.398,.016)):
        a=np.array([x0,w0]);e=np.array([x1,w1]);d=e-a;L=np.linalg.norm(d);d/=L;n=np.array([-d[1],d[0]]);c.line([a,(a+e)/2+n*.0012,e],.0050,hx('#0b0b1c'),taper=(0,0));
        for t in np.arange(.006,L-.003,.0075): m=a+d*t;c.line([m-n*.0058-d*.0012,m+n*.0058+d*.0012],.0021,SZ,sm=False)
    # brzeg dołu i mankietów
    def paski(col,P,N,sl,fr):
        col=col.copy();k=~sl&(P[:,1]<HEM+.019)&(P[:,1]>HEM+.0175);col[k]=CZ;k=~sl&fr&(np.abs(P[:,0])<.0022)&(P[:,1]>1.17)&(P[:,2]<-.05);return col
    def pasT(col,P,N,sl,fr):
        a=np.abs(P[:,0]);t=np.where(sl,P[:,2]>ACz(a)-.002,~fr);k=t&(a>.080)&(a<.195)&(np.abs(P[:,1]-(1.226+.10*np.minimum(a,.125)))<.0118);col=col.copy();col[k]=hx(POM);return col
    pt.fun+=[paski,pasT]
    kurtka=Part('kurtka','Tops',shell(J,cuts,4300,.006),pt)
    # --- koszula ---
    K=smin(closed(F,.05)-.0035,C-.0035,.004);pk=Gora(BIEL,ax=lambda y:.2);pk.szew=False;SC=hx('#a9adc0')
    pk.f.c.line([(-.010,1.1),(-.010,1.33)],.0012,SC,sm=False);pk.f.c.line([(.010,1.1),(.010,1.33)],.0012,SC,sm=False)
    for y in(1.195,1.232,1.268): pk.f.c.poly([(.0042*np.cos(t),y+.0042*np.sin(t)) for t in np.linspace(0,6.28,16)[:-1]],hx('#6d7086'),sm=False)
    for s in(-1,1): pk.f.fald([(s*.040,1.262),(s*.030,1.225),(s*.012,1.190)],.007)
    obs=lambda P:np.maximum(np.abs(P[:,0])-.066,np.where(P[:,2]<0,1.135,1.318)-P[:,1])
    gors=Part('koszula','Tops',shell(K,[obs,lambda P:P[:,1]-(1.311+.25*(P[:,2]-.01)),lambda P:P[:,2]-.010],700,.003),pk)
    # kołnierz koszuli: stójka i wykładane rogi
    szx=lambda P:P[:,2]
    NK=np.minimum(np.hypot(X/.0425,(Z-.011)/.0405)-1,9)*.042 # walec szyi
    top=lambda P:1.322+np.interp(P[:,2],[-.045,.0,.055],[-.012,.010,.030])
    ko=smax(NK-.0095-.10*(1.345-Y).clip(0,.05),-(NK-.004),.001)
    kp=plaski(BIEL,.8)
    def kpaint(P,N,main): c=kp(P,N,main);d=np.abs(P[:,0]);return c
    stoj=Part('kołnierz koszuli','Tops',shell(NK-.0065-.12*(1.345-Y).clip(0,.06),[lambda P:P[:,1]-top(P),lambda P:(1.288+.35*(P[:,2]-.01).clip(-.02,.06))-P[:,1],lambda P:np.where(P[:,2]<-.01,.0035+.40*(P[:,1]-1.286).clip(0,1)-np.abs(P[:,0]),-1)],420,.0025),plaski('#c3c4cc',.8))
    YT=(1.322+np.interp(g[2][0,0],[-.045,.0,.055],[-.012,.010,.030]))[None,None,:]
    LI=(NK-.0115-.42*(YT-Y).clip(0,.08)*1.5).astype(np.float32);LI=smin(LI,K-.0030,.006).astype(np.float32);kat=lambda P:np.abs(np.arctan2(P[:,0],-(P[:,2]-.012)))
    dol_=lambda P:top(P)-np.interp(kat(P),[0,.30,.42,.80,1.2,1.6,3.14],[.044,.050,.046,.025,.018,.018,.019])
    kra=lambda P:np.where(P[:,2]<-.01,.0125+.12*np.abs(top(P)-P[:,1]-.0)-np.abs(P[:,0]),-1);l0=plaski(BIEL,.72)
    def lipa(P,N,main): c=l0(P,N,main);e=np.minimum(np.abs(dol_(P)-P[:,1]),np.abs(kra(P)));c[main&(e<.0013)]=hx('#4a4d66');c[main&(np.abs(e-.0045)<.0005)]=SC;return c
    lisc=Part('kołnierz koszuli','Tops',shell(LI,[lambda P:P[:,1]-top(P)-.0005,lambda P:dol_(P)-P[:,1],lambda P:kra(P),lambda P:np.where(P[:,1]<1.306,np.abs(P[:,0])-.054,-1.)],420,.0025),lipa)
    # --- kołnierz kurtki (wykładany) ---
    kol=[]
    reg_f=[(.045,1.36),(.077,1.36),(.0775,1.300),(.086,1.258),(.048,1.216),(.033,1.250),(.050,1.300)]
    Lf=inpoly([(-a,b_) for a,b_ in reg_f]);Rf=inpoly(reg_f);yb=curve((0,1.283),(.040,1.284),(.060,1.290),(.074,1.304),(.080,1.33))
    def kreg(P):
        a=np.abs(P[:,0]);fr_=np.minimum(Lf(P[:,0],P[:,1]),Rf(P[:,0],P[:,1]));ty=np.maximum(yb(a)-P[:,1],a-.0775);w=ss(-.010,.010,P[:,2]);return fr_*(1-w)+ty*w
    pkol=Gora('#2c2c68',ax=lambda y:.3);pkol.szew=False
    off=lambda : .0045+.0075*np.exp(-np.maximum(np.hypot(X/1.12,Z-.018)-.052,0)/.012)
    KF=J-off().astype(np.float32);kk=Part('kołnierz kurtki','Tops',shell(KF,[kreg,otw,lambda P:P[:,1]-(1.330+.20*(P[:,2]-.02))],900,.004),pkol)
    def lam(P):  # lamówka po krawędzi zewnętrznej kołnierza
        return np.abs(kreg(P)+.0035)-.0022
    def kolp(P,N,main): c=pkol(P,N,main);k=(kreg(P)>-.0036);c[k]=hx(POM);c[k&~main]=hx(POM)*.75;return c
    kk.paint=kolp
    # --- znak na plecach: pas przez barki i wypalone logo (Accessory) ---
    zc=pt.zc;ty=lambda P:zc(P[:,1])-.012-P[:,2]
    pas=lambda P:np.abs(P[:,1]-(1.226+.10*np.abs(P[:,0])))-.0135
    ppas=Gora(POM,ax=lambda y:.3);ppas.szew=False
    for s in(-1,1): ppas.b.c.line([(-.15,1.241+s*.0105),(0,1.226+s*.0105),(.15,1.241+s*.0105)],.0014,hx('#a83f10'),sm=False)
    for x in(-.06,.085): ppas.b.fald([(x,1.243),(x+.012,1.228),(x+.03,1.222)],.006)
    pasek=panel(J,.0022,[ty,pas,lambda P:np.abs(P[:,0])-.092],420,'Accessory',ppas,'pas na barkach',.003)
    lg=Gora('#2f2f66',ax=lambda y:.3);lg.szew=False;c=lg.b.c;Cx,Cy=0,1.105;KO=hx('#cfc4b2');PAL=hx('#3a2220');BR=hx('#7a4a34');kol_=lambda r,x=0,y=0,a0=0,a1=360,n=60:[(Cx+x+r*np.cos(t),Cy+y+r*np.sin(t)) for t in np.radians(np.linspace(a0,a1,n))]
    c.poly(kol_(.0445)[:-1],hx('#26264f'),sm=False);c.line(kol_(.040),.0062,KO,sm=False)
    c.poly([(Cx-.006,Cy-.016),(Cx+.024,Cy-.016),(Cx+.024,Cy+.016),(Cx-.006,Cy+.016)],KO,sm=False);c.line([(Cx+.009,Cy+.001),(Cx+.009,Cy+.017)],.0050,hx('#26264f'),sm=False)
    for y_,x_ in((.011,-.021),(.0,-.028),(-.011,-.021)): c.line([(Cx+x_,Cy+y_),(Cx-.010,Cy+y_)],.0046,KO,sm=False)
    R=np.random.default_rng(4);bl=lambda cx_,cy_,r,k,am:[(cx_+(r+am*R.uniform(-1,1))*np.cos(t),cy_+(r+am*R.uniform(-1,1))*np.sin(t)) for t in np.linspace(0,2*np.pi,k)[:-1]]
    c.poly(bl(Cx+.031,Cy-.028,.0245,13,.005),BR);c.poly(bl(Cx+.034,Cy-.031,.0185,12,.0045),PAL);c.poly(bl(Cx-.034,Cy+.030,.0115,10,.003),BR);c.poly(bl(Cx-.035,Cy+.031,.0075,9,.002),PAL);c.poly(bl(Cx-.012,Cy-.034,.006,8,.002),PAL)
    logo=panel(J,.0016,[ty,lambda P:np.hypot(P[:,0]-Cx,P[:,1]-Cy)-.0475],260,'Accessory',lg,'logo',.0025,px=1.6)
    # --- mankiety koszuli ---
    MF=np.abs(X);mk=(np.hypot(Y-ACy(MF),Z-ACz(MF))-.0315-.0006*0).astype(np.float32);mank=Part('mankiety','Tops',shell(mk,[lambda P:.488-np.abs(P[:,0]),lambda P:np.abs(P[:,0])-.521],240,.0025),plaski(BIEL,.8))
    # --- spodnie ---
    dol,DF=spodnie(F,C,g);bu,BF=butyA(g,F)
    por=porty()
    kryje=[(J,lambda P:(P[:,1]>HEM+.012)&(np.abs(P[:,0])<.495)&(P[:,1]<1.300-.0*P[:,0])&~((P[:,2]<0)&(Vp(P[:,0],P[:,1])<.006))),(K,lambda P:(P[:,1]>1.15)&(P[:,1]<1.295)&(np.abs(P[:,0])<.058)),(DF,lambda P:(P[:,1]>.075)&(P[:,1]<.93)),(BF,lambda P:P[:,1]<.13),(mk,lambda P:(np.abs(P[:,0])>.45)&(np.abs(P[:,0])<.512))]
    return [kurtka,gors,stoj,lisc,kk,mank,denka(J,GRAN)]+dol+bu+[pasek,logo,por],kryje
def spodnie(F,C,g):
    X,Y,Z=g;SP='#45434a'
    def pasek_(c,P,N,u,y,k):
        c=c.copy();b=y>.895;c[b]=hx('#2b211c');kl=b&(np.abs(P[:,0])<.019)&(P[:,2]<0);c[kl]=hx('#8f97a6');c[kl&(np.abs(P[:,0])<.013)&(np.abs(y-.9135)<.0095)]=hx('#2b211c');c[np.abs(y-.895)<.0011]*=.4;return c
    def fl(x,y,p,s):
        z=lambda t:np.abs((t%1)*2-1)**1.5
        return .006*np.exp(-((y-.115)/.045)**2)*z((y+.012*np.cos(p-.6*s))/.034)+.004*np.exp(-((y-.50)/.045)**2)*z((y+.010*np.sin(p))/.034)*(.4+.6*(.5-.5*np.cos(p)))
    L=nogawki(g,curve((.04,.047),(.10,.047),(.30,.050),(.50,.054),(.62,.062),(.74,.073),(.86,.078)),curve((.04,.056),(.10,.052),(.30,.051),(.50,.060),(.62,.068),(.76,.081),(.88,.088)),curve((.04,.052),(.10,.050),(.30,.058),(.50,.057),(.62,.065),(.76,.079),(.88,.090)),cx=curve((0,.054),(.103,.054),(.30,.059),(.52,.061),(.70,.074),(.87,.078)),fald=fl)
    D_=smin(smax(C-.0065,.74-Y,.03),L,.022);p=Dol(SP);p.fun.append(pasek_);CI=hx('#26252b');LJ=hx('#5c5a63')
    for k in(-1,1):
        n=p.n[k];n.c.dash([(.099,.09),(.099,.80)],.0010,LJ,.006,.004) if 0 else None
        # kieszeń udowa po zewnętrznej, płaska
        n.c.poly([(.058,.655),(.128,.655),(.128,.535),(.058,.535)],hx('#4d4b53'),sm=False);n.c.line([(.058,.655),(.128,.655),(.128,.535),(.058,.535),(.058,.655)],.0016,CI,sm=False);n.c.poly([(.055,.662),(.131,.662),(.131,.628),(.093,.618),(.055,.628)],hx('#55535c'),sm=False);n.c.line([(.055,.662),(.131,.662),(.131,.628),(.093,.618),(.055,.628),(.055,.662)],.0016,CI,sm=False);n.c.poly([(.093+.0035*np.cos(t),.634+.0035*np.sin(t)) for t in np.linspace(0,6.2,12)],hx('#8f97a6'),sm=False)
        n.c.line([(-.028,.893),(-.012,.862),(.03,.838),(.075,.832)],.0016,CI);n.c.dash([(-.026,.886),(-.008,.857),(.032,.833),(.075,.827)],.0009,LJ,.005,.004)
        for a in(((-.09,.505),(-.045,.492),(.0,.497),9),((.085,.515),(.045,.500),(.01,.505),8),((-.09,.465),(-.055,.452),(-.015,.458),9),((.09,.455),(.05,.446),(.02,.452),7),((-.10,.80),(-.060,.775),(-.03,.768),9) if k<0 else ((-.10,.785),(-.07,.758),(-.05,.748),8),((.10,.15),(.05,.135),(-.02,.142),9),((-.10,.118),(-.05,.104),(.02,.108),10),((.10,.095),(.06,.084),(.02,.086),7),((-.10,.195),(-.06,.18),(-.02,.183),7)): n.fald(a[:3],a[3]/1000,(1,0))
        for a in(((.18,.76),(.13,.735),(.10,.74),10),((-.18,.72),(-.14,.70),(-.11,.705),9),((.185,.515),(.15,.50),(.11,.505),11),((-.185,.49),(-.15,.475),(-.115,.48),10),((.185,.13),(.15,.115),(.11,.12),9),((-.185,.16),(-.14,.145),(-.11,.15),8)): n.fald(a[:3],a[3]/1000,(1,0))
    return [Part('spodnie','Bottoms',shell(D_,[lambda P:P[:,1]-.932,lambda P:.062-P[:,1]],3000,.005),p)],D_
def butyA(g,F):
    B=buty(g,.17,.022,.007);K=hx('#3a302a');PO_=hx('#6a6058')
    def paint(P,N,main):
        c=np.tile(K,(len(P),1));y=P[:,1];s=y<.0225;c[s]=PO_;c[(y>.0205)&(y<.0235)]=K*.45
        x=np.abs(P[:,0])-.047;z=P[:,2];lk=(np.abs(x)<.016)&(z<-.028)&(z>-.085)&(y>.04)
        for z0 in(-.036,-.048,-.060,-.072): c[(np.abs(z-z0-.25*np.abs(x))<.0017)&(np.abs(x)<.015)&(y>.04)]=hx('#b7ab98')
        c[(np.abs(np.abs(x)-.0185)<.0010)&(z<-.02)&(z>-.088)&(y>.04)]=K*.45;c[(np.abs(z+.090)<.0010)&(y>.024)]=K*.45;c[(np.abs(z-.012)<.0010)&(y>.024)&(y<.12)]=K*.45
        c[~main&~s]*=.6;return c
    return [Part('buty','Shoes',shell(B,[lambda P:P[:,1]-.150],1900,.004),paint)],B
