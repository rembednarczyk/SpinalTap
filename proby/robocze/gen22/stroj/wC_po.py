"""C. Kurs dachami, po poprawkach: piaskowa kurtka zamiast żółtej, węższy panel z portami, luźniejsze spodnie, pełne podeszwy."""
from kroj_po import *
POM='#f0641e';PIA='#94805a';CZA='#262330';BUT='#3d2f2a'
LS=.482;RS=.408;HEM=.955
def buduj():
    F,g=pola_po(.010);X,Y,Z=g;C=closed(F,.07,1.4);cx=lambda y:0*y;z0=lambda t:np.abs((t%1)*2-1)**1.5
    tz=curve((.95,-.018),(1.05,-.030),(1.12,-.026),(1.2,-.010),(1.3,.008))
    tr=tubeY(X,Y,Z,cx,tz,curve((.94,.136),(.985,.134),(1.02,.137),(1.08,.137),(1.18,.142),(1.24,.139),(1.32,.10)),curve((.94,.108),(1.0,.109),(1.05,.111),(1.13,.118),(1.18,.116),(1.25,.090),(1.32,.055)),curve((.94,.098),(1.0,.093),(1.05,.091),(1.12,.088),(1.2,.082),(1.32,.058)),2.5);tr=smax(tr,Y-1.268,.03)
    def fr(x,p):
        a=np.abs(x);inn=.5-.5*np.cos(p);l=.0045*np.exp(-((a-.335)/.030)**2)*z0((a+.012*np.cos(p))/.029)*(.25+.75*inn);return l+np.where(x<0,.0040*np.exp(-((a-.462)/.028)**2)*z0((a+.009*np.sin(p))/.024),-.0045*ss(.385,.408,a)+.0030*np.exp(-((a-.372)/.016)**2))
    sl=rekaw(g,curve((.10,.052),(.135,.0545),(.17,.0530),(.22,.0475),(.33,.0410),(.44,.0400),(.485,.0350)),fald=fr);J=smin(smin(C-.0085,tr,.02),sl,.018)
    otw=lambda P:np.where(P[:,1]>1.27,(1-np.hypot(P[:,0]/.0525,(P[:,2]-.010)/.050))*.05,-.05)
    pt=Gora(PIA,ax=lambda y:.140);f,b=pt.f,pt.b;CI=hx('#4a3f28');JA=hx('#c9b78e');CZ=hx(CZA);BL='#b8a478';BB='#e2d6b4';RBL=hx('#3f3b4c')
    pw=curve((.94,.015),(1.10,.018),(1.20,.024),(1.27,.036),(1.36,.044)) # panel: 3 cm w pasie, ok. 7 cm pod karkiem
    zc=pt.zc
    def reg(col,P,N,sl,fr_):
        col=col.copy();x,y,z=P.T;a=np.abs(x);t=(~sl)&(z>zc(y));w_=a-pw(y);col[t&(w_<.0085)]=hx('#7c6a45');col[t&(np.abs(w_-.0085)<.0010)]=CI;col[t&(w_<0)]=CZ;col[t&(np.abs(w_)<.0011)]=CI*.6
        dsz=t&(np.abs(w_-.0055)<.0006)&(np.sin(y*950)>-.2);col[dsz]=JA
        h=(~sl)&(y<HEM+.030);col[h]=CZ;th=np.arctan2(x,-(z-zc(y)))*.13;col[h&(np.abs(((th/.0095)%1)-.5)<.15)]=RBL;col[(~sl)&(np.abs(y-HEM-.030)<.0013)]=CI*.5
        w=phi_r(P)*RR;kon=np.where(x<0,LS,RS);m=sl&(a>kon-.034);col[m]=CZ;col[m&(np.abs(((w/.0085)%1)-.5)<.15)]=RBL;col[sl&(np.abs(a-kon+.034)<.0012)]=CI*.5;return col
    pt.fun.append(reg)
    f.c.poly([(-.014,.98),(-.014,1.34),(.014,1.34),(.014,.98)],hx('#8c7950'),sm=False)
    for s in(-1,1): f.c.line([(s*.014,.988),(s*.014,1.33)],.0018,CI,sm=False)
    f.c.line([(-.003,.988),(-.003,1.33)],.0036,CZ,sm=False)
    for y in(1.03,1.13,1.23): f.c.poly([(.0052*np.cos(t)+.006,y+.0052*np.sin(t)) for t in np.linspace(0,6.28,16)[:-1]],hx('#2a2730'),sm=False)
    for s in(-1,1):
        f.c.line([(s*.142,1.225),(s*.085,1.213),(s*.014,1.213)],.0018,CI)
        q=[(s*.034,1.150),(s*.092,1.158),(s*.092,1.132),(s*.063,1.120),(s*.034,1.124)];f.c.poly(q,hx('#8f7b50'),sm=False);f.c.line(q+q[:1],.0018,CI,sm=False);b.c.line([(s*.142,1.225),(s*.085,1.213),(s*.034,1.213)],.0018,CI)
    f.fald([(.142,1.195),(.112,1.176),(.092,1.174)],.013,(1,0));f.fald([(-.145,1.095),(-.11,1.078),(-.080,1.082)],.013,(1,0));f.fald([(.143,1.050),(.11,1.034),(.070,1.038)],.013,(1,0))
    for x in(-.10,-.045,.060,.115): f.fald([(x,.985),(x+.003,1.013)],.007,(1,0))
    b.fald([(-.142,1.180),(-.115,1.162),(-.085,1.160)],.014,(1,0));b.fald([(.145,1.105),(.11,1.088),(.070,1.090)],.013,(1,0));b.fald([(-.143,1.045),(-.11,1.028),(-.065,1.032)],.013,(1,0))
    for x in(-.085,.050,.105): b.fald([(x,.985),(x+.002,1.011)],.007,(1,0))
    blysk(f,[([(-.118,1.292),(-.124,1.270),(-.116,1.245)],.012,1)],BL,BB);blysk(b,[([(.112,1.290),(.118,1.268),(.110,1.245)],.012,1)],BL,BB)
    R=np.random.default_rng(9)
    def pek(cv,x,y,L,n):
        for i in range(n):
            p=np.array([x+R.uniform(-L,L),y+R.uniform(-L*.6,L*.6)]);q=[p];a=R.uniform(0,6.28)
            for _ in range(4): a+=R.uniform(-.9,.9);p=p+R.uniform(.007,.014)*np.array([np.cos(a),np.sin(a)*.7]);q.append(p)
            cv.c.line(q,.0022,hx('#5d4f33'),sm=False,taper=(.3,.3))
    for k in(-1,1):
        r=pt.r[k];c=r.c;c.line([(.140,-.080),(.33,-.082),((.45 if k<0 else .37),-.075)],.0016,CI)
        if k<0: blysk(r,[([(.150,-.022),(.175,-.030),(.215,-.022)],.012,1)],BL,BB)
        for x,w,a,e in((.160,.013,-.135,-.055),(.305,.013,-.135,-.03),(.345,.012,.14,.05))+(((.432,.008,-.13,.02),) if k<0 else ()): r.fald([(x,a),(x+.009,(a+e)/2),(x-.004,e)],w,(1,0))
        t=np.linspace(0,2*np.pi,40)[:-1];L_=[(.318+(.055 if k<0 else .046)*np.cos(q),.062+.040*np.sin(q)) for q in t];c.poly(L_,hx('#867248'),sm=False);c.line(L_+L_[:1],.0018,CI,sm=False)
    pek(f,-.095,1.285,.018,3);pek(b,-.085,1.27,.020,3)
    kur=Part('kurtka','Tops',shell(J,[lambda P:HEM-P[:,1],konce(LS,RS),lambda P:np.where(np.abs(P[:,0])<.075,P[:,1]-(1.322+.20*(P[:,2]-.02)),-.05),otw],4400,.006),pt)
    # stójka: niższa o ok. 1,5 cm po bokach, 0,5 cm bliżej szyi, z tyłu schodzi w V
    NK=((np.hypot(X/.048,(Z-.010)/.044)-1)*.046).astype(np.float32);kat=lambda P:np.abs(np.arctan2(P[:,0],-(P[:,2]-.010)));gora_=lambda P:np.interp(kat(P),[0,.5,1.4,2.0,2.35],[1.324,1.327,1.333,1.329,1.310])
    ST=(NK-.0060-.06*(1.345-Y).clip(0,.08)).astype(np.float32)
    def sp(P,N,main):
        c=np.tile(hx('#8c7950'),(len(P),1));c[(P[:,1]>gora_(P)-.0045)]=CZ;c[(np.abs(P[:,0]+.003)<.0022)&(P[:,2]<0)]=CZ;c[((P[:,0]*N[:,0]+(P[:,2]-.01)*N[:,2])<0)]=CZ;c[~main]=CZ;return c
    sto=Part('stójka','Tops',shell(ST,[lambda P:P[:,1]-gora_(P),lambda P:(1.268+.30*(P[:,2]+.03).clip(0,.03))-P[:,1],lambda P:kat(P)-2.28],620,.0030),sp)
    # --- podkoszulek: luźniejszy, dłuższy ---
    pas_=tubeY(X,Y,Z,cx,curve((.83,-.002),(.95,-.016),(1.04,-.030),(1.2,-.02)),curve((.83,.143),(.90,.139),(.95,.132),(1.03,.112),(1.2,.10)),curve((.83,.098),(.95,.099),(1.04,.088),(1.2,.08)),curve((.83,.099),(.95,.091),(1.04,.072),(1.2,.07)),2.4)
    U=smin(C-.0060,smax(pas_,.84-Y,.05),.02);HU=.842
    # --- spodnie: luz większy o ok. 1,5 cm na stronę ---
    def fl(x,y,p,s): return .0030*np.exp(-((y-.440)/.03)**2)*z0((y+.010*np.sin(p))/.032)+.0040*np.exp(-((y-.392)/.026)**2)*z0((y+.008*np.cos(p))/.026)
    L=nogawki(g,curve((.10,.040),(.30,.046),(.345,.0480),(.385,.0505),(.50,.0560),(.62,.0640),(.74,.074),(.86,.077)),curve((.10,.040),(.30,.046),(.345,.049),(.385,.057),(.50,.060),(.62,.071),(.76,.083),(.88,.089)),curve((.10,.045),(.30,.055),(.345,.058),(.385,.068),(.50,.061),(.62,.070),(.76,.083),(.88,.090)),cx=curve((0,.047),(.103,.047),(.30,.054),(.52,.062),(.70,.074),(.87,.077)),fald=fl)
    D_=smin(smax(C-.0065,.74-Y,.03),L,.022);p=Dol('#3a3546');CK=hx('#121018')
    U=(smin(U,smax(D_-.0050,.83-Y,.006),.012)-.0).astype(np.float32);J0=J;J=J
    pu=Gora('#262330',ax=lambda y:.3);pu.szew=False;pu.f.fald([(.14,.925),(.09,.910),(.04,.914)],.010,(1,0));pu.b.fald([(-.14,.920),(-.09,.905),(-.04,.910)],.010,(1,0));pu.fun.append(lambda col,P,N,sl,fr:np.where((np.abs(P[:,1]-HU-.016)<.0012)[:,None],hx('#4a4556'),col))
    pod=Part('podkoszulek','Tops',shell(U,[lambda P:HU-P[:,1],lambda P:P[:,1]-1.002],760,.004),pu)
    szy=Part('podkoszulek','Tops',shell(NK-.0030-.05*(1.345-Y).clip(0,.08),[lambda P:P[:,1]-(1.319+.20*(P[:,2]-.02)),lambda P:1.262-P[:,1]],360,.002),plaski('#262330',.8))
    pleT=C-.0045;ple=Part('podkoszulek','Tops',shell(pleT,[lambda P:np.maximum(np.abs(P[:,0])-.072,.0-P[:,2]),lambda P:1.245-P[:,1],lambda P:P[:,1]-(1.321+.10*(P[:,2]-.02))],240,0),plaski('#262330',.8))
    zw=lambda P:np.maximum(np.abs(P[:,0])-.0060,np.maximum(zc(P[:,1])-P[:,2],np.maximum(HEM+.034-P[:,1],P[:,1]-1.262)))
    def zp_(P,N,main): c=np.tile(hx(POM),(len(P),1));x,y=P[:,0],P[:,1];c[(np.abs(x)<.0020)]=hx('#5a1c08');c[(np.abs(x)<.0036)&(((y/.0075)%1)<.45)]=hx('#ffb27a');c[~main]*=.6;return c
    zam=Part('zamek','Accessory',shell(J-.0062,[zw],420,.0050),zp_,px=1.8)
    su=lambda P:np.maximum(np.maximum(np.abs(P[:,0])-.0066,np.abs(P[:,1]-1.248)-.0140),zc(P[:,1])-P[:,2]);suw=Part('zamek','Accessory',shell(J-.0088,[su],80,.004),plaski('#8d929c',.6),px=1.8)
    for k in(-1,1):
        n=p.n[k];n.c.line([(-.004,.862),(.014,.822),(.05,.800),(.09,.794)],.0020,CK);n.c.line([(-.075,.635),(0,.650),(.075,.635)],.0018,CK)
        for a in(((-.12,.79),(-.085,.772),(-.065,.768),10),((.11,.415),(.06,.404),(.02,.408),9)) : n.fald(a[:3],a[3]/1000,(1,0))
        for a in(((.18,.76),(.14,.735),(.115,.74),10),((.185,.525),(.15,.51),(.115,.515),10),((-.185,.445),(-.15,.432),(-.12,.436),9)): n.fald(a[:3],a[3]/1000,(1,0))
    def paskiN(c,P,N,u,y,k): c=c.copy();m=(np.minimum(np.abs(y-.558),np.abs(y-.500))<.0075);c[m]=hx('#17151c');return c
    p.fun.append(paskiN);spd=Part('spodnie','Bottoms',shell(D_,[lambda P:P[:,1]-.905,lambda P:.315-P[:,1]],2500,.004),p)
    lk=curve((.40,.058),(.50,.0605),(.56,.064));el=lambda P:(np.hypot((np.abs(P[:,0])-lk(P[:,1]))/.040,(P[:,1]-.530)/.058)-1)*.038;kfr=lambda P:P[:,2]-(LCz(P[:,1])-.006)
    KP=D_-(.0065+.0060*np.clip(1-((np.abs(X)-.061)/.044)**2-((Y-.530)/.062)**2,0,1)).astype(np.float32);NAK=hx('#5a5866')
    def np_(P,N,main):
        c=np.tile(NAK,(len(P),1));x=np.abs(P[:,0])-lk(P[:,1]);y=P[:,1];e=el(P);c[np.abs(e+.0070)<.0014]=CK;c[(np.abs(y-.530)<.0016)&(e<-.0070)]=CK;c[(e<-.010)&(y>.545)&(np.abs(x*np.sign(P[:,0])*-1+.008)<.005)&(y<.565)]=hx('#8a8a98');c[~main]*=.55;return c
    nak=Part('nakolanniki','Bottoms',shell(KP,[el,kfr],520,.007),np_)
    HB=.352;sza=nogawki(g,curve((.05,.036),(.10,.038),(.20,.043),(.30,.053),(.36,.056)),curve((.05,.040),(.10,.040),(.20,.042),(.30,.053),(.36,.057)),curve((.05,.040),(.10,.038),(.20,.050),(.30,.062),(.36,.066)),top=.40)
    BF=buty_po(g,.40,.024,.007,szaft=sza);BU=hx(BUT);PD=hx('#7f7163')
    def bp(P,N,main):
        c=np.tile(BU,(len(P),1));x,y,z=np.abs(P[:,0])-LCx(P[:,1]),P[:,1],P[:,2];s=y<.0245;c[s]=PD;c[(y<.004)&(((z/.020)%1)<.25)]=PD*.6;d=BU*.4;c[np.abs(y-.0252)<.0014]=d;q=np.arctan2(x,-(z-LCz(y)))
        c[(np.abs(z+.080)<.0013)&(y>.026)&(y<.08)]=d;c[(np.abs(y-HB+.016)<.0012)]=d
        for y0 in(.112,.300): c[(np.abs(y-y0)<.0095)&(y>.03)]=hx('#241b18');k=(np.abs(y-y0)<.0120)&(np.abs(q-1.0)<.20);c[k]=hx('#a9adb5');c[k&(np.abs(y-y0)<.0060)&(np.abs(q-1.0)<.10)]=hx('#241b18')
        sh=(np.sin((y-.125)*150+2*q)>.80)&(y>.125)&(y<.185);c[sh]*=S1;c[~main&~s]*=.6;return c
    bu=Part('buty','Shoes',shell(BF,[lambda P:P[:,1]-HB],2700,.005),bp)
    kryje=[(J,lambda P:(P[:,1]>HEM+.02)&(P[:,0]>-LS+.012)&(P[:,0]<RS-.012)&(P[:,1]<1.285)),(pleT,lambda P:(P[:,2]>.0)&(np.abs(P[:,0])<.066)&(P[:,1]>1.25)&(P[:,1]<1.300)),(U,lambda P:(P[:,1]>HU+.01)&(P[:,1]<1.0)),(D_,lambda P:(P[:,1]>.33)&(P[:,1]<.90)),(BF,lambda P:P[:,1]<HB-.01),pod_spodem(.62,1.0)]
    return [kur,przedluz(J,pt),sto,pod,szy,ple,zam,suw,spd,nak,bu,porty()],kryje
