"""A. Ostatni kurs, po poprawkach: krótsza kurtka kurierska ze stójką, zapięta wyżej, szary podkoszulek, pas z wraku jako pasek, wysokie buty."""
from kroj_po import *
POM='#f0641e';GRAN='#26244c';PODK='#a7a29b';SP='#665a4e'
RS=.408;HEM=.936
def buduj():
    F,g=pola_po(.012);X,Y,Z=g;C=closed(F,.06)
    cx=lambda y:0*y
    tz=curve((.78,.0),(.90,-.006),(1.0,-.020),(1.10,-.022),(1.2,-.010),(1.3,.008))
    tr=tubeY(X,Y,Z,cx,tz,curve((.90,.140),(.95,.137),(1.03,.126),(1.10,.127),(1.18,.136),(1.24,.134),(1.32,.10)),curve((.90,.104),(.95,.107),(1.02,.109),(1.12,.115),(1.18,.115),(1.25,.088),(1.32,.055)),curve((.90,.096),(.95,.088),(1.0,.080),(1.10,.077),(1.2,.077),(1.32,.058)),2.5)
    tr=smax(tr,Y-1.264,.03)
    z=lambda t:np.abs(((t)%1)*2-1)**1.5
    def fr(x,p):
        a=np.abs(x);inn=.5-.5*np.cos(p);l=.0045*np.exp(-((a-.335)/.030)**2)*z((a+.012*np.cos(p))/.028)*(.25+.75*inn)+.0035*np.exp(-((a-.478)/.026)**2)*z((a+.008*np.sin(p))/.022)
        pr=.0045*np.exp(-((a-.330)/.026)**2)*z((a+.012*np.cos(p))/.028)*(.25+.75*inn)+.0062*ss(.366,.371,a)+.0012*ss(.385,.389,a) # prawy: podwinięty, gruby mankiet
        return np.where(x<0,l,pr)
    sl=rekaw(g,curve((.10,.050),(.14,.0510),(.20,.0450),(.33,.0395),(.45,.0380),(.50,.0375),(.51,.0365)),x0=.10,fald=fr)
    J=smin(smin(C-.008,tr,.02),sl,.018)
    otw=lambda P:np.maximum(np.where(P[:,1]>1.27,(1-np.hypot(P[:,0]/.0525,(P[:,2]-.010)/.050))*.05,-.05),np.where(P[:,2]<.010,-Vp(P[:,0],P[:,1]),-.05))
    Vp=inpoly([(-.056,1.37),(-.050,1.320),(-.034,1.282),(-.007,1.234),(0,1.230),(.007,1.234),(.034,1.282),(.050,1.320),(.056,1.37)])
    szyja=lambda P:np.where(np.abs(P[:,0])<.075,P[:,1]-(1.322+.20*(P[:,2]-.02)),-.05)
    cuts=[lambda P:HEM-P[:,1],konce(.507,RS),szyja,otw]
    pt=Gora(GRAN,ax=lambda y:.128);f,b=pt.f,pt.b;CZ=hx('#121124');JA=hx('#45436c');SZ=hx('#d8cfbb');M=hx('#8f97a6');DK=hx('#1c1b39');OT=hx('#77748f')
    # przód: zamek do góry, jeden szew karczka, dwa cięcia boczne
    f.c.poly([(-.0085,.90),(-.0085,1.25),(.0085,1.25),(.0085,.90)],CZ,sm=False);f.c.line([(0,.90),(0,1.25)],.0036,M,sm=False);f.c.dash([(0,.90),(0,1.25)],.0054,hx('#5a6070'),.0024,.0026)
    for s in(-1,1):
        f.c.poly([(s*.150,1.36),(s*.150,1.236),(s*.09,1.222),(s*.0085,1.222),(s*.0085,1.36)],DK,sm=False);f.c.line([(s*.150,1.236),(s*.09,1.222),(s*.0085,1.222)],.0020,CZ)
        f.c.line([(s*.100,1.222),(s*.094,1.12),(s*.098,1.0),(s*.104,.92)],.0018,CZ)
        f.c.line([(s*.052,1.035),(s*.096,.972)],.0075,CZ,sm=False);f.c.line([(s*.052,1.035),(s*.096,.972)],.0026,M,sm=False)
    f.fald([(.125,1.185),(.10,1.168),(.066,1.164)],.014,(1,0));f.fald([(-.125,1.165),(-.105,1.148),(-.080,1.146)],.013,(1,0));f.fald([(.14,1.055),(.115,1.040),(.090,1.044)],.012,(1,0));f.fald([(-.14,1.085),(-.115,1.070),(-.088,1.076)],.012,(1,0));f.fald([(-.13,.968),(-.10,.955),(-.055,.962)],.010,(1,0))
    blysk(f,[([(.104,1.292),(.112,1.270),(.106,1.248)],.011,1),([(-.070,1.200),(-.056,1.190),(-.036,1.192)],.007,0)],'#46446e','#a9a8c4')
    # otarcie po pasie: jeden szeroki, jasny ślad, lewy bark -> prawe biodro
    p0,p1=np.array([-.100,1.222]),np.array([.112,.930]);d=(p1-p0)/np.linalg.norm(p1-p0);n=np.array([-d[1],d[0]]);R=np.random.default_rng(7);q=lambda t,o:tuple(p0+(p1-p0)*t+n*o)
    for t0,t1,o0,w0 in((.00,.30,-.006,.021),(.10,.42,.010,.012),(.36,.66,-.004,.017),(.50,.80,.010,.011),(.70,.95,-.003,.020)): # starta skóra: szerokie, zwężane smugi w jednym jasnym tonie
        T_=np.linspace(0,1,13);k=np.sin(np.pi*T_)**.55;f.c.poly([q(t0+(t1-t0)*t,o0-w0/2*m+R.uniform(-.0016,.0016)) for t,m in zip(T_,k)]+[q(t0+(t1-t0)*t,o0+w0/2*m+R.uniform(-.0016,.0016)) for t,m in zip(T_[::-1],k[::-1])],OT,sm=False)
    for t,o,l in((.06,-.006,.13),(.42,-.004,.14),(.75,-.003,.13)): f.c.line([q(t,o),q(t+l/2,o+.001),q(t+l,o)],.0038,hx(GRAN),taper=(0,0))
    # tył
    for s in(-1,1): b.c.line([(s*.084,1.215),(s*.080,1.05),(s*.088,.92)],.0018,CZ)
    b.c.line([(-.130,1.226),(0,1.215),(.130,1.226)],.0018,CZ)
    b.fald([(-.128,1.170),(-.105,1.150),(-.080,1.148)],.013,(1,0));b.fald([(.132,1.110),(.112,1.090),(.088,1.088)],.012,(1,0));b.fald([(-.135,1.030),(-.10,1.010),(-.050,1.014)],.013,(1,0));b.fald([(.135,1.000),(.10,.982),(.060,.982)],.012,(1,0))
    blysk(b,[([(-.050,1.030),(-.032,1.018),(-.010,1.020)],.008,1)],'#46446e','#a9a8c4')
    for k in(-1,1):
        r=pt.r[k];c=r.c;e=.505 if k<0 else .366;c.line([(.10,-.075),(.33,-.078),(e,-.070)],.0016,CZ)
        for x,w,a,e_ in((.150,.013,-.13,-.05),(.310,.013,-.135,-.03),(.340,.013,.14,.03))+(((.470,.008,-.13,-.02),) if k<0 else ()): r.fald([(x,a),(x+.008,(a+e_)/2),(x-.004,e_)],w,(1,0))
        c.line([(.200,-.145),(.200,.145)],.0225,hx(POM),sm=False);c.line([(.2120,-.145),(.2120,.145)],.0014,hx('#a83f10'),sm=False);c.line([(.1880,-.145),(.1880,.145)],.0014,hx('#a83f10'),sm=False)
        blysk(r,[([(.135,-.020),(.155,-.028),(.180,-.022)],.010,1)],'#46446e','#a9a8c4')
        if k<0: c.line([(.486,-.145),(.486,.145)],.0018,CZ,sm=False)
    c=pt.r[1].c;c.poly([(.3665,-.145),(.3665,.145),(.42,.145),(.42,-.145)],hx('#6f6a76'),sm=False);c.line([(.3665,-.145),(.3665,.145)],.0022,CZ,sm=False);c.line([(.3865,-.145),(.3865,.145)],.0014,hx('#4c4856'),sm=False)
    c=pt.r[-1].c # lewe przedramię: jedno długie cięcie, grubo zszyte
    a=np.array([.348,-.062]);e=np.array([.452,-.020]);d=e-a;L=np.linalg.norm(d);d/=L;n=np.array([-d[1],d[0]]);c.line([a,(a+e)/2+n*.003,e],.0115,hx('#0d0c18'),taper=(0,0))
    for t in np.linspace(.010,L-.010,8): m=a+d*t+n*.0025*np.sin(np.pi*t/L);c.line([m-n*.0105-d*.0015,m+n*.0105+d*.0015],.0040,SZ,sm=False)
    paczka(c,.254,-.020,.0250,CZ,SZ)
    def pasT(col,P,N,sl,fr):
        a=np.abs(P[:,0]);t=np.where(sl,P[:,2]>ACz(a)-.002,~fr);u=np.abs(P[:,1]-(1.252+.08*np.minimum(a,.125)));k=t&(a>.080)&(a<.195);col=col.copy();col[k&(u<.0128)]=hx(POM);col[k&(np.abs(u-.0128)<.0008)]=hx('#a83f10');return col
    pt.fun+=[pasT]
    kurtka=Part('kurtka','Tops',shell(J,cuts,4100,.006),pt)
    # stójka kurtki, rozpięta z przodu
    NK=((np.hypot(X/.048,(Z-.010)/.044)-1)*.046).astype(np.float32);kat=lambda P:np.abs(np.arctan2(P[:,0],-(P[:,2]-.010)));gora_=lambda P:np.interp(kat(P),[0,.5,1.4,2.2,3.14],[1.322,1.328,1.340,1.342,1.339])
    ST=(NK-.0085-.10*(1.345-Y).clip(0,.08)).astype(np.float32);ro=lambda P:np.where(P[:,2]<0,.010+.62*(P[:,1]-1.262).clip(0,1)-np.abs(P[:,0]),-1)
    def sp(P,N,main):
        c=np.tile(DK,(len(P),1));inn=((P[:,0]*N[:,0]+(P[:,2]-.01)*N[:,2])<0);c[inn]=hx('#6f6a76');e=np.minimum(gora_(P)-P[:,1],-ro(P));c[~inn&(np.abs(e-.0050)<.0009)]=JA;c[~main]=CZ;return c
    sto=Part('stójka','Tops',shell(ST,[lambda P:P[:,1]-gora_(P),lambda P:(1.268+.30*(P[:,2]+.03).clip(0,.03))-P[:,1],ro],620,.0040),sp)
    # podkoszulek: gors i lamówka przy szyi
    K=smin(closed(F,.05)-.0035,C-.0035,.004);pk=Gora(PODK,ax=lambda y:.2);pk.szew=False
    for s in(-1,1): pk.f.fald([(s*.034,1.292),(s*.022,1.266),(s*.004,1.250)],.006)
    gors=Part('podkoszulek','Tops',shell(K,[lambda P:np.maximum(np.abs(P[:,0])-.066,np.where(P[:,2]<0,1.195,1.318)-P[:,1]),lambda P:P[:,1]-(1.311+.25*(P[:,2]-.01)),lambda P:P[:,2]-.010],560,.003),pk)
    top=lambda P:1.318+.20*(P[:,2]-.02);pp=plaski(PODK,.8)
    def szp(P,N,main): c=pp(P,N,main);c[main&(np.abs(top(P)-P[:,1]-.0105)<.0008)]=hx('#6d6862');return c
    szy=Part('podkoszulek','Tops',shell(NK-.0032-.06*(1.345-Y).clip(0,.08),[lambda P:P[:,1]-top(P),lambda P:1.262-P[:,1]],380,.002),szp)
    # pas na barkach i znak (Accessory)
    zc=pt.zc;ty=lambda P:zc(P[:,1])-.012-P[:,2];pas=lambda P:np.abs(P[:,1]-(1.252+.08*np.abs(P[:,0])))-.0140
    ppas=Gora(POM,ax=lambda y:.3);ppas.szew=False
    for s in(-1,1): ppas.b.c.line([(-.15,1.264+s*.0112),(0,1.252+s*.0112),(.15,1.264+s*.0112)],.0016,hx('#a83f10'),sm=False)
    pasek=panel(J,.0022,[ty,pas,lambda P:np.abs(P[:,0])-.092],420,'Accessory',ppas,'pas na barkach',.003)
    lg=Gora(GRAN,ax=lambda y:.3);lg.szew=False;c=lg.b.c;Cx,Cy,Rz_=0,1.140,.0600;KO=hx('#d6cbb6');PAL=hx('#171018');BR=hx('#7d4a30');TL=hx('#1c1b39')
    paczka(c,Cx,Cy,Rz_-.001,TL,KO)
    R=np.random.default_rng(4);T_=np.linspace(0,1,18);wz=lambda o,am:[(Cx-.010+.075*t+o+R.uniform(-am,am),Cy-.066+.092*t+R.uniform(-am,am)-o) for t in T_] # brzeg przepalenia, prawa dolna trzecia
    kr=[(Cx+.09,Cy+.03),(Cx+.09,Cy-.09),(Cx-.012,Cy-.09)];c.poly(wz(-.0045,.0030)+kr,BR,sm=False);c.poly(wz(.0010,.0030)+kr,PAL,sm=False)
    logo=panel(J,.0016,[ty,lambda P:np.hypot(P[:,0]-Cx,P[:,1]-Cy)-Rz_],340,'Accessory',lg,'logo',.0025,px=1.6)
    dol,DF,tas=spodnie(F,C,g);bu,BF=butyA(g)
    kryje=[(J,lambda P:(P[:,1]>HEM+.012)&(P[:,0]>-.495)&(P[:,0]<RS-.012)&(P[:,1]<1.290)&~((P[:,2]<0)&(Vp(P[:,0],P[:,1])<.006))),(K,lambda P:(P[:,1]>1.20)&(P[:,1]<1.292)&(np.abs(P[:,0])<.058)&(P[:,2]<.0)),(DF,lambda P:(P[:,1]>.24)&(P[:,1]<.94)),(BF,lambda P:P[:,1]<.24),pod_spodem(.62,1.0)]
    return [kurtka,gors,szy,sto,przedluz(J,pt)]+dol+bu+[pasek,logo]+tas+[porty()],kryje
def spodnie(F,C,g):
    X,Y,Z=g;WY=.950
    def fl(x,y,p,s):
        z=lambda t:np.abs((t%1)*2-1)**1.5
        return .0050*np.exp(-((y-.300)/.030)**2)*z((y+.012*np.cos(p-.6*s))/.030)+.004*np.exp(-((y-.50)/.045)**2)*z((y+.010*np.sin(p))/.036)*(.4+.6*(.5-.5*np.cos(p)))
    L=nogawki(g,curve((.18,.040),(.235,.042),(.262,.0485),(.32,.0510),(.50,.0545),(.62,.062),(.74,.071),(.86,.074)),curve((.18,.042),(.235,.044),(.262,.055),(.32,.055),(.50,.060),(.62,.068),(.76,.080),(.88,.087)),curve((.18,.050),(.235,.052),(.262,.066),(.32,.066),(.50,.057),(.62,.065),(.76,.079),(.88,.089)),cx=curve((0,.050),(.103,.050),(.30,.056),(.52,.061),(.70,.073),(.87,.076)),fald=fl)
    D_=smin(smax(C-.0065,.74-Y,.03),L,.022);p=Dol(SP);CI=hx('#37322e');LJ=hx('#8b837a');KI=hx('#7c756c')
    for k in(-1,1):
        n=p.n[k]
        n.c.poly([(.052,.665),(.134,.665),(.134,.520),(.052,.520)],KI,sm=False);n.c.line([(.052,.665),(.134,.665),(.134,.520),(.052,.520),(.052,.665)],.0022,CI,sm=False);n.c.poly([(.049,.674),(.137,.674),(.137,.634),(.093,.622),(.049,.634)],hx('#867f75'),sm=False);n.c.line([(.049,.674),(.137,.674),(.137,.634),(.093,.622),(.049,.634),(.049,.674)],.0022,CI,sm=False)
        n.c.line([(-.028,.900),(-.012,.866),(.03,.840),(.075,.834)],.0020,CI)
        for a in(((-.09,.505),(-.045,.492),(.0,.497),10),((.09,.455),(.05,.446),(.02,.452),8),((-.10,.80),(-.075,.780),(-.055,.776),9) if k<0 else ((.085,.515),(.045,.500),(.01,.505),9),((-.10,.315),(-.05,.300),(.02,.304),10),((.10,.288),(.06,.278),(.02,.281),8)): n.fald(a[:3],a[3]/1000,(1,0))
        for a in(((.18,.76),(.14,.735),(.115,.74),11),((.185,.515),(.15,.50),(.11,.505),11),((-.185,.49),(-.15,.475),(-.115,.48),10),((.185,.320),(.15,.306),(.11,.310),9)): n.fald(a[:3],a[3]/1000,(1,0))
    dol=[Part('spodnie','Bottoms',shell(D_,[lambda P:P[:,1]-WY,lambda P:.215-P[:,1]],2900,.005),p)]
    # pas z wraku zamiast paska: czarna taśma, pomarańczowa klamra z lewej, strzępiony koniec
    Yb=.9145;TA=hx('#1b1b21');R=np.random.default_rng(12);zab=R.uniform(-.0045,.0045,20)
    def tp(P,N,main):
        c=np.tile(TA,(len(P),1));u=P[:,1]-Yb
        for q_ in(-.0125,.0125): c[np.abs(u-q_)<.0016]=hx('#4a4c57')
        c[~main]*=.7;return c
    ta=Part('pas','Accessory',shell(D_-.0032,[lambda P:np.abs(P[:,1]-Yb)-.0195],900,.003),tp)
    kx=-.052;box=lambda P,x,y,a,b_,r:np.hypot(np.maximum(np.abs(P[:,0]-x)-a+r,0),np.maximum(np.abs(P[:,1]-y)-b_+r,0))-r
    def kl(P,N,main):
        c=np.tile(hx(POM),(len(P),1));x,y=P[:,0]-kx,P[:,1]-Yb;e=box(P,kx,Yb,.0215,.0240,.006);c[e>-.0024]=hx('#a83f10');c[(np.abs(x+.0115)<.0022)&(np.abs(y)<.0150)]=hx('#1a1a1e');c[np.abs(np.maximum(np.abs(x-.0040)-.0085,np.abs(y)-.0120))<.0011]=hx('#7a2a0a');c[~main]*=.62;return c
    kla=Part('klamra','Accessory',shell(D_-.0085,[lambda P:box(P,kx,Yb,.0215,.0240,.006),lambda P:P[:,2]],260,.007),kl,px=1.6)
    tx=-.082;dn=lambda P:.832+np.interp(P[:,0],np.linspace(tx-.02,tx+.02,20),zab)*1.3
    def og(P,N,main): c=tp(P,N,main);u=P[:,0]-tx;c[:]=TA;c[np.abs(np.abs(u)-.0125)<.0016]=hx('#4a4c57');f_=(P[:,1]-dn(P));c[(f_<.016)&(np.sin(P[:,0]*2600)>-.1)]=hx('#8f8f98');c[~main]*=.7;return c
    kon=Part('koniec pasa','Accessory',shell(D_-.0048,[lambda P:np.abs(P[:,0]-tx)-.0185,lambda P:dn(P)-P[:,1],lambda P:P[:,1]-(Yb+.014),lambda P:P[:,2]],240,.0025),og,px=1.3)
    return dol,D_,[ta,kla,kon]
def butyA(g):
    H=.252;sza=nogawki(g,curve((.05,.036),(.10,.038),(.20,.045),(.26,.050),(.30,.051)),curve((.05,.040),(.10,.041),(.20,.046),(.26,.051),(.30,.052)),curve((.05,.040),(.10,.034),(.16,.040),(.22,.052),(.26,.059),(.30,.062)),top=.33)
    B=buty_po(g,.32,.026,.007,szaft=sza);K=hx('#3d3028');PO_=hx('#7a7066');d=K*.42;SN=hx('#b7ab98')
    def paint(P,N,main):
        c=np.tile(K,(len(P),1));x,y,z=np.abs(P[:,0])-LCx(P[:,1]),P[:,1],P[:,2];s=y<.0265;c[s]=PO_;c[(y>.0245)&(y<.0275)]=d;fi=np.arctan2(x,-(z-LCz(y)))
        jez=((y>.085)&(y<H-.012)&(np.abs(fi)<.42)&(z<LCz(y)))|((z>-.085)&(z<-.02)&(np.abs(x)<.017)&(y>.045)&(y<.10));c[jez]=K*.72
        for y0 in np.arange(.105,H-.016,.021): c[jez&(np.abs(y-y0-.020*np.abs(fi))<.0021)]=SN
        for z0 in(-.040,-.055,-.070): c[jez&(y<=.10)&(np.abs(z-z0-.25*np.abs(x))<.0020)]=SN
        c[(np.abs(z+.090)<.0013)&(y>.028)&(y<.08)]=d;c[(np.abs(z-.012)<.0012)&(y>.028)&(y<.125)]=d;c[np.abs(y-H+.014)<.0014]=d;c[(y>H-.0126)]=hx('#54453b')
        c[~main&~s]*=.6;return c
    return [Part('buty','Shoes',shell(B,[lambda P:P[:,1]-H],2500,.005),paint)],B
