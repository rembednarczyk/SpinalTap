"""C. Kurs dachami: krótka żółta kurtka przeciwdeszczowa, czarny podkoszulek, wąskie spodnie, wysokie buty."""
from kroj import *
POM='#f0641e';ZOL='#b08d3c';CZA='#23202a';BUT='#3d2f2a'
def buduj():
    F,g=pola();X,Y,Z=g;C=closed(F,.07,1.4);cx=lambda y:0*y;z0=lambda t:np.abs((t%1)*2-1)**1.5
    tz=curve((.95,-.018),(1.05,-.030),(1.12,-.026),(1.2,-.010),(1.3,.008))
    tr=tubeY(X,Y,Z,cx,tz,curve((.94,.124),(.985,.127),(1.02,.134),(1.08,.136),(1.18,.140),(1.24,.136),(1.32,.10)),curve((.94,.094),(1.0,.104),(1.05,.110),(1.13,.118),(1.18,.116),(1.25,.090),(1.32,.055)),curve((.94,.080),(1.0,.086),(1.05,.090),(1.12,.088),(1.2,.082),(1.32,.058)),2.6);tr=smax(tr,Y-1.268,.03)
    def fr(x,p):
        a=np.abs(x);inn=.5-.5*np.cos(p);return .0055*np.exp(-((a-.335)/.030)**2)*z0((a+.012*np.cos(p))/.027)*(.25+.75*inn)+.0050*np.exp(-((a-.462)/.028)**2)*z0((a+.009*np.sin(p))/.023)
    SX=.482
    sl=rekaw(g,curve((.10,.052),(.135,.0555),(.17,.0545),(.22,.0490),(.33,.0435),(.44,.0425),(.485,.0365)),fald=fr);J=smin(smin(C-.0085,tr,.02),sl,.018)
    HEM=.958
    # tył: V aż pod kark, przód: zapięte pod szyję
    def otw(P):
        x,y,z=P.T;r=np.hypot(x/.0515,(z-.010)/.050);w=np.where(y>1.27,(1-r)*.05,-.05);v=np.where(z>.012,(.052-(1.335-y).clip(0,1)*.86)-np.abs(x),-.05);v=np.where(y<1.272,-.05,v);return np.maximum(w,v)
    pt=Gora(ZOL,ax=lambda y:.140);f,b=pt.f,pt.b;CI=hx('#54401a');JA=hx('#d8bd72');CZ=hx(CZA);BL='#cfae5c';BB='#f3e3b0'
    pw=curve((.94,.026),(1.10,.030),(1.22,.040),(1.30,.056),(1.36,.075)) # czarny panel na plecach
    zc=pt.zc
    def reg(col,P,N,sl,fr_):
        col=col.copy();x,y,z=P.T;a=np.abs(x);k=(~sl)&(z>zc(y))&(a<pw(y));col[k]=CZ;col[(~sl)&(z>zc(y))&(np.abs(a-pw(y))<.0011)]=CI*.5
        h=(~sl)&(y<HEM+.030);col[h]=CZ;th=np.arctan2(x,-(z-zc(y)))*.13;col[h&(np.abs(((th/.0075)%1)-.5)<.18)]=hx('#37333f');col[(~sl)&(np.abs(y-HEM-.030)<.0012)]=CI*.4
        w=phi_r(P)*RR;m=sl&(a>SX-.034);col[m]=CZ;col[m&(np.abs(((w/.0070)%1)-.5)<.18)]=hx('#37333f');col[np.abs(a-SX+.034)<.0011]=CI*.4;return col
    pt.fun.append(reg)
    # przód: plisa z zamkiem, karczek, kieszenie napierśne
    f.c.poly([(-.014,.98),(-.014,1.34),(.014,1.34),(.014,.98)],hx('#9c7b30'),sm=False)
    for s in(-1,1): f.c.line([(s*.014,.988),(s*.014,1.33)],.0016,CI,sm=False)
    f.c.line([(-.003,.988),(-.003,1.33)],.0034,CZ,sm=False)
    for y in(1.02,1.09,1.16,1.23): f.c.poly([(.0048*np.cos(t)+.006,y+.0048*np.sin(t)) for t in np.linspace(0,6.28,16)[:-1]],hx('#2a2730'),sm=False);f.c.poly([(.0020*np.cos(t)+.005,y+.001+.0020*np.sin(t)) for t in np.linspace(0,6.28,10)[:-1]],hx('#8f97a6'),sm=False)
    for s in(-1,1):
        f.c.line([(s*.142,1.225),(s*.085,1.213),(s*.014,1.213)],.0016,CI);f.c.dash([(s*.142,1.219),(s*.085,1.207),(s*.016,1.207)],.0010,JA,.005,.003)
        f.c.poly([(s*.034,1.150),(s*.092,1.158),(s*.092,1.132),(s*.063,1.120),(s*.034,1.124)],hx('#a5833540'[:7]),sm=False);f.c.line([(s*.034,1.150),(s*.092,1.158),(s*.092,1.132),(s*.063,1.120),(s*.034,1.124),(s*.034,1.150)],.0016,CI,sm=False)
        f.fald([(s*.142,1.20),(s*.112,1.178),(s*.090,1.176)],.013,(1,0));f.fald([(s*.145,1.105),(s*.11,1.085),(s*.065,1.090)],.013,(1,0));f.fald([(s*.143,1.045),(s*.11,1.025),(s*.055,1.030)],.013,(1,0));f.fald([(s*.02,1.052),(s*.05,1.040),(s*.085,1.046)],.008)
        for x,l in((.03,.03),(.062,.026),(.095,.034),(.120,.028)): f.fald([(s*x,.985),(s*(x+.003),.985+l)],.007,(1,0));b.fald([(s*(x+.012),.985),(s*(x+.014),.985+l)],.007,(1,0))
        b.fald([(s*.142,1.19),(s*.115,1.170),(s*.075,1.166)],.014,(1,0));b.fald([(s*.145,1.115),(s*.11,1.095),(s*.055,1.098)],.013,(1,0));b.fald([(s*.143,1.055),(s*.11,1.032),(s*.050,1.036)],.014,(1,0))
        b.c.line([(s*.142,1.225),(s*.085,1.213),(s*.042,1.213)],.0016,CI)
    blysk(f,[([(-.118,1.292),(-.124,1.270),(-.116,1.245)],.013,1),([(.112,1.296),(.120,1.276),(.115,1.255)],.009,1),([(-.075,1.196),(-.055,1.190),(-.030,1.193)],.009,1),([(.085,1.105),(.070,1.075),(.076,1.05)],.009,0),([(-.078,1.075),(-.068,1.05),(-.076,1.02)],.010,1)],BL,BB)
    blysk(b,[([(-.112,1.290),(-.118,1.268),(-.110,1.245)],.012,1),([(.085,1.150),(.075,1.13),(.082,1.10)],.009,1),([(-.095,1.08),(-.085,1.06),(-.092,1.03)],.009,0)],BL,BB)
    R=np.random.default_rng(9)
    def pek(cv,x,y,L,n): # pęknięta powłoka: łamane rysy z odpryskami
        for i in range(n):
            p=np.array([x+R.uniform(-L,L),y+R.uniform(-L*.6,L*.6)]);q=[p];a=R.uniform(0,6.28)
            for _ in range(4): a+=R.uniform(-.9,.9);p=p+R.uniform(.005,.011)*np.array([np.cos(a),np.sin(a)*.7]);q.append(p)
            cv.c.line(q,.0014,hx('#6a5122'),sm=False,taper=(.3,.3))
            if i%2==0: cv.c.poly([q[1],q[2],q[2]+np.array([.004,.003]),q[1]+np.array([.001,.005])],hx('#e0cd96'),sm=False)
    for k in(-1,1):
        r=pt.r[k];c=r.c;c.line([(.140,.024),(.33,.024),(.45,.020)],.0014,CI);c.line([(.140,-.080),(.33,-.082),(.45,-.075)],.0014,CI)
        blysk(r,[([(.150,-.022),(.175,-.030),(.215,-.022)],.013,1),([(.240,-.034),(.275,-.043),(.315,-.032)],.010,1),([(.365,-.05),(.395,-.058),(.43,-.048)],.009,0),([(.150,.036),(.185,.046),(.24,.040)],.010,1),([(.375,.030),(.405,.038),(.435,.028)],.007,0)],BL,BB)
        for x,w,a,e in((.160,.013,-.135,-.055),(.168,.011,.135,.06),(.300,.012,-.135,-.03),(.320,.010,.14,.03),(.345,.012,-.13,-.02),(.365,.010,.135,.05),(.432,.008,-.13,.02),(.444,.008,.13,-.01),(.420,.007,.12,.03)): r.fald([(x,a),(x+.009,(a+e)/2),(x-.004,e)],w,(1,0))
        c.poly([(.312,.040),(.350,.034),(.366,.062),(.350,.092),(.318,.094),(.302,.066)],hx('#7d6430'));c.poly([(.322,.050),(.346,.047),(.355,.064),(.343,.082),(.322,.082),(.313,.066)],hx('#c6ab69'));pek(r,.170,.004,.022,7);pek(r,.335,.066,.022,5)
    pek(f,-.095,1.285,.020,5);pek(f,.10,1.27,.022,6);pek(b,.085,1.27,.022,6)
    kur=Part('kurtka','Tops',shell(J,[lambda P:HEM-P[:,1],lambda P:np.abs(P[:,0])-SX,lambda P:np.where(np.abs(P[:,0])<.075,P[:,1]-(1.322+.20*(P[:,2]-.02)),-.05),otw],4400,.006),pt)
    # stójka z przodu i boków, z tyłu schodzi w V
    NK=((np.hypot(X/.048,(Z-.010)/.044)-1)*.046).astype(np.float32);tw=lambda P:1.352-.0*P[:,2]
    kat=lambda P:np.abs(np.arctan2(P[:,0],-(P[:,2]-.010)));gora_=lambda P:np.interp(kat(P),[0,.5,1.4,2.0,2.35],[1.334,1.338,1.347,1.340,1.312])
    ST=(NK-.0095-.10*(1.345-Y).clip(0,.08)).astype(np.float32);zp=lambda P:.0001-np.where(P[:,2]<0,np.abs(P[:,0]+.003)-.0022,1)
    def sp(P,N,main):
        c=np.tile(hx('#9c7b30'),(len(P),1));c[(P[:,1]>gora_(P)-.0045)]=CZ;c[(np.abs(P[:,0]+.003)<.0022)&(P[:,2]<0)]=CZ;inn=((P[:,0]*N[:,0]+(P[:,2]-.01)*N[:,2])<0);c[inn]=CZ;c[~main]=CZ;return c
    sto=Part('stójka','Tops',shell(ST,[lambda P:P[:,1]-gora_(P),lambda P:(1.268+.30*(P[:,2]+.03).clip(0,.03))-P[:,1],lambda P:kat(P)-2.28],620,.0035),sp)
    # --- podkoszulek ---
    pas_=tubeY(X,Y,Z,cx,curve((.84,-.002),(.95,-.016),(1.04,-.036),(1.2,-.02)),curve((.84,.150),(.90,.146),(.95,.134),(1.03,.110),(1.2,.10)),curve((.84,.096),(.95,.098),(1.04,.085),(1.2,.08)),curve((.84,.100),(.95,.090),(1.04,.070),(1.2,.07)),2.2)
    U=smin(C-.0050,smax(pas_,.86-Y,.05),.02)-(.0055*(1-ss(.90,.945,Y))).astype(np.float32);HU=.862;pu=Gora('#24212b',ax=lambda y:.3);pu.szew=False
    for s in(-1,1):
        for cv in(pu.f,pu.b): cv.fald([(s*.14,.935),(s*.09,.918),(s*.03,.925)],.010,(1,0));cv.fald([(s*.145,.900),(s*.10,.888),(s*.06,.893)],.008,(1,0))
    pu.fun.append(lambda col,P,N,sl,fr:np.where((np.abs(P[:,1]-HU-.016)<.0010)[:,None],hx('#4a4556'),col))
    pod=Part('podkoszulek','Tops',shell(U,[lambda P:HU-P[:,1],lambda P:P[:,1]-1.012],700,.004),pu)
    szy=Part('podkoszulek','Tops',shell(NK-.0035-.06*(1.345-Y).clip(0,.08),[lambda P:P[:,1]-(1.326+.20*(P[:,2]-.02)),lambda P:1.262-P[:,1]],360,.002),plaski('#24212b',.8))
    pleT=C-.0045;ple=Part('podkoszulek','Tops',shell(pleT,[lambda P:np.maximum(np.abs(P[:,0])-.072,.0-P[:,2]),lambda P:1.245-P[:,1],lambda P:P[:,1]-(1.321+.10*(P[:,2]-.02))],240,0),plaski('#24212b',.8))
    # --- zamek wzdłuż kręgosłupa (Accessory) ---
    zw=lambda P:np.maximum(np.abs(P[:,0])-.0052,np.maximum(zc(P[:,1])-P[:,2],np.maximum(HEM+.032-P[:,1],P[:,1]-1.272)))
    def zp_(P,N,main): c=np.tile(hx(POM),(len(P),1));x,y=P[:,0],P[:,1];c[(np.abs(x)<.0016)]=hx('#5a1c08');c[(np.abs(x)<.0030)&(((y/.0048)%1)<.45)]=hx('#ffb27a');c[~main]*=.6;return c
    zam=Part('zamek','Accessory',shell(J-.0045,[zw],420,.0025),zp_,px=1.8)
    su=lambda P:np.maximum(np.maximum(np.abs(P[:,0])-.0062,np.abs(P[:,1]-1.258)-.0155),zc(P[:,1])-P[:,2]);suw=Part('zamek','Accessory',shell(J-.0082,[su],80,.004),plaski('#c9ced6',.6),px=1.8)
    # --- spodnie ---
    def fl(x,y,p,s): return .0028*np.exp(-((y-.545)/.04)**2)*z0((y+.010*np.sin(p))/.030)+.0035*np.exp(-((y-.385)/.030)**2)*z0((y+.008*np.cos(p))/.024)
    L=nogawki(g,curve((.10,.040),(.30,.047),(.38,.0490),(.50,.0460),(.62,.0545),(.74,.071),(.86,.077)),curve((.10,.040),(.30,.048),(.38,.050),(.50,.054),(.62,.064),(.76,.080),(.88,.087)),curve((.10,.045),(.30,.058),(.38,.061),(.50,.053),(.62,.063),(.76,.079),(.88,.088)),fald=fl)
    D_=smin(smax(C-.0055,.74-Y,.03),L,.022);p=Dol('#35313f');CK=hx('#121018');LJ=hx('#46414f')
    for k in(-1,1):
        n=p.n[k];n.c.line([(-.004,.862),(.014,.822),(.05,.800),(.09,.794)],.0016,CK);n.c.line([(-.075,.625),(0,.640),(.075,.625)],.0015,CK);n.c.line([(-.075,.42),(0,.412),(.075,.42)],.0015,CK)
        blysk(n,[([(.030,.745),(.036,.70),(.028,.655)],.009,0)],'#4a4557','#666075')
        for a in(((-.12,.80),(-.07,.775),(-.03,.77),10),((-.12,.66),(-.08,.645),(-.05,.648),8),((.10,.66),(.07,.645),(.05,.648),8),((.11,.40),(.06,.39),(.02,.395),8),((-.11,.405),(-.06,.392),(-.02,.398),8),((.18,.76),(.14,.735),(.11,.74),10),((-.18,.72),(-.15,.70),(-.12,.705),9),((.185,.525),(.15,.51),(.11,.515),10),((-.185,.50),(-.15,.487),(-.12,.492),9)): n.fald(a[:3],a[3]/1000,(1,0))
    def paskiN(c,P,N,u,y,k): c=c.copy();m=(np.minimum(np.abs(y-.558),np.abs(y-.500))<.0065);c[m]=hx('#17151c');e=np.minimum(np.abs(np.abs(y-.558)-.0065),np.abs(np.abs(y-.500)-.0065))<.0007;c[e]=CK;return c
    p.fun.append(paskiN)
    spd=Part('spodnie','Bottoms',shell(D_,[lambda P:P[:,1]-.905,lambda P:.300-P[:,1]],2300,.004),p)
    # nakolanniki: twarda płytka
    el=lambda P:(np.hypot((np.abs(P[:,0])-LCx(P[:,1]))/.036,(P[:,1]-.530)/.056)-1)*.036;kfr=lambda P:P[:,2]-(LCz(P[:,1])-.006)
    KP=D_-(.0065+.0060*np.clip(1-((np.abs(X)-.057)/.040)**2-((Y-.530)/.060)**2,0,1)).astype(np.float32);NAK=hx('#4b4a55')
    def np_(P,N,main):
        c=np.tile(NAK,(len(P),1));x=np.abs(P[:,0])-LCx(P[:,1]);y=P[:,1];e=el(P);c[np.abs(e+.0068)<.0011]=CK;c[(np.abs(y-.530)<.0013)&(e<-.0068)]=CK;k=(e<-.010)&(y>.545)&(np.abs(x*np.sign(P[:,0])*-1+.008)<.005)&(y<.565);c[k]=hx('#8a8a98')
        for a,b_,s_ in((-.012,.512,1),(.006,.505,-1),(.012,.520,1)): c[(np.abs((x-a)-.6*(y-b_)*s_)<.0008)&(np.abs(y-b_)<.009)]=hx('#8a8a98')
        c[~main]*=.55;return c
    nak=Part('nakolanniki','Bottoms',shell(KP,[el,kfr],520,.007),np_)
    # --- wysokie buty ---
    HB=.352;sza=nogawki(g,curve((.05,.036),(.10,.038),(.20,.043),(.30,.053),(.36,.056)),curve((.05,.040),(.10,.040),(.20,.042),(.30,.053),(.36,.057)),curve((.05,.044),(.10,.043),(.20,.050),(.30,.062),(.36,.066)),top=.40)
    BF=buty(g,.40,.022,.007,szaft=sza);BU=hx(BUT);PD=hx('#76695a')
    def bp(P,N,main):
        c=np.tile(BU,(len(P),1));x,y,z=np.abs(P[:,0])-LCx(P[:,1]),P[:,1],P[:,2];s=y<.0225;c[s]=PD;d=BU*.4;c[np.abs(y-.0232)<.0014]=d
        c[(np.abs(z+.080)<.0012)&(y>.024)&(y<.08)]=d;c[(np.abs(y-HB+.016)<.0010)]=d
        zew=x>0;c[zew&(np.abs(z-(LCz(y)+.004))<.0022)&(y>.07)]=hx('#8f97a6')*.8;c[zew&(np.abs(np.abs(z-(LCz(y)+.004))-.0052)<.0009)&(y>.066)]=d
        for y0 in(.112,.300): c[(np.abs(y-y0)<.0085)&(y>.03)]=hx('#241b18');c[(np.abs(np.abs(y-y0)-.0085)<.0009)]=d;k=(np.abs(y-y0)<.0110)&(np.abs(np.arctan2(x,-(z-LCz(y)))-1.0)<.18);c[k]=hx('#a9adb5');c[k&(np.abs(y-y0)<.0060)&(np.abs(np.arctan2(x,-(z-LCz(y)))-1.0)<.10)]=hx('#241b18')
        for a_,y1,y2,w in((.5,.20,.27,.005),(-.6,.17,.23,.004)): q=np.arctan2(x,-(z-LCz(y)));t=np.clip((y-y1)/(y2-y1),0,1);c[(y>y1)&(y<y2)&(np.abs(q-a_-.12*np.sin(3*t))*.05<w*np.sin(np.pi*t))]=hx('#6a5248')
        sh=(np.sin((y-.125)*150+2*np.arctan2(x,-(z-LCz(y))))>.72)&(y>.125)&(y<.185);c[sh]*=S1;c[~main&~s]*=.6;return c
    bu=Part('buty','Shoes',shell(BF,[lambda P:P[:,1]-HB],2700,.005),bp)
    kryje=[(J,lambda P:(P[:,1]>HEM+.02)&(np.abs(P[:,0])<SX-.012)&(P[:,1]<1.285)),(pleT,lambda P:(P[:,2]>.0)&(np.abs(P[:,0])<.066)&(P[:,1]>1.25)&(P[:,1]<1.305)),(U,lambda P:(P[:,1]>HU+.01)&(P[:,1]<1.0)),(D_,lambda P:(P[:,1]>.31)&(P[:,1]<.90)),(BF,lambda P:P[:,1]<HB-.01)]
    return [kur,denka(J,ZOL),sto,pod,szy,ple,zam,suw,spd,nak,bu,porty()],kryje
