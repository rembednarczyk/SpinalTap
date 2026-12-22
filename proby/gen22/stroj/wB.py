"""B. Pasy z wraku: dzianina, spodnie robocze z wysokim stanem, szelki z pasów auta, ciężkie buty."""
from kroj import *
POM='#f0641e';DZ='#a3938f';SP='#4a3630';PAS='#15161a'
def buduj():
    F,g=pola();X,Y,Z=g;C=closed(F,.08,1.4);cx=lambda y:0*y;z0=lambda t:np.abs((t%1)*2-1)**1.4
    # dzianina: blisko ciała, bez wcięcia w talii
    tr=tubeY(X,Y,Z,cx,curve((.95,-.02),(1.05,-.036),(1.12,-.034),(1.2,-.014),(1.3,.008)),curve((.95,.120),(1.02,.106),(1.10,.106),(1.18,.116),(1.24,.120),(1.32,.09)),curve((.95,.090),(1.05,.086),(1.13,.092),(1.18,.100),(1.25,.080),(1.32,.055)),curve((.95,.080),(1.05,.072),(1.12,.080),(1.2,.076),(1.32,.055)),2.3);tr=smax(tr,Y-1.262,.03)
    def fr(x,p):
        a=np.abs(x);inn=.5-.5*np.cos(p);return .0075*np.exp(-((a-.392)/.030)**2)*(z0((a+.010*np.sin(p+.7))/.0195))+.0030*np.exp(-((a-.320)/.030)**2)*z0((a+.010*np.cos(p))/.026)*(.3+.7*inn)
    SX=.428
    sl=rekaw(g,curve((.10,.0455),(.14,.0465),(.20,.0425),(.33,.0385),(.38,.0385),(.415,.0375),(.44,.0360)),fald=fr);K=(smin(smin(C-.0055,tr,.02),sl,.016)+.0055*(1-ss(1.040,1.066,Y))).astype(np.float32)
    def otw(P): r=np.hypot(P[:,0]/.056,(P[:,2]-.008)/np.where(P[:,2]<.008,.0485,.047));return np.where(P[:,1]>1.27,(1-r)*.05,-.05)
    pt=Gora(DZ,ax=lambda y:.1195);f,b=pt.f,pt.b;L1=hx('#8c7c79');L2=hx('#b9aaa5')
    def prazki(col,P,N,sl,fr):
        col=col.copy();x,y,z=P.T;a=np.abs(x);w=phi_r(P)*RR
        k=~sl;th=np.where(k,np.arctan2(x,-(z-pt.zc(y)))*.115,w);rb=(np.abs(((th/.0088)%1)-.5)<.13);col[rb&~((sl&(a>SX-.034)))]=hx('#978783');m=sl&(a>SX-.034);col[m]=hx('#94847f');col[m&(np.abs(((w/.0062)%1)-.5)<.17)]=hx('#7b6c69');col[np.abs(a-(SX-.034))<.0011]=L1*.6;return col
    pt.fun.append(prazki)
    for s in(-1,1):
        for cv in(f,b): cv.fald([(s*.125,1.195),(s*.100,1.172),(s*.074,1.166)],.012,(1,0));cv.fald([(s*.125,1.150),(s*.106,1.128),(s*.088,1.124)],.009,(1,0));cv.fald([(s*.13,1.075),(s*.095,1.062),(s*.05,1.070)],.010,(1,0));cv.fald([(s*.02,1.088),(s*.055,1.076),(s*.095,1.082)],.007)
        r=pt.r[s]
        for x,w,a,e in((.145,.012,-.13,-.05),(.155,.010,.13,.06),(.300,.011,-.135,-.03),(.318,.009,.14,.03),(.338,.010,-.13,-.03),(.366,.0055,-.13,.05),(.380,.0050,.135,-.02),(.391,.0050,-.12,.02),(.246,.008,.13,.05)): r.fald([(x,a),(x+.007,(a+e)/2),(x-.003,e)],w,(1,0))
    b.fald([(-.05,1.10),(0,1.092),(.045,1.102)],.007)
    HEMK=1.012
    dz=Part('dzianina','Tops',shell(K,[lambda P:HEMK-P[:,1],lambda P:np.abs(P[:,0])-SX,lambda P:np.where(np.abs(P[:,0])<.075,P[:,1]-(1.320+.22*(P[:,2]-.02)),-.05),otw],4300,.0045),pt)
    # ściągacz przy szyi: rulon wzdłuż dekoltu
    t=np.linspace(-np.pi,np.pi,240,endpoint=False);ring=[]
    zz=.008-np.where(np.cos(t)>0,.0545,.0475)*np.cos(t);xx=.0565*np.sin(t);ys=np.linspace(1.22,1.36,281)
    for x,z in zip(xx,zz):
        v_=at(K,np.stack([np.full(281,x),ys,np.full(281,z)],1));k=np.nonzero(v_<0)[0];ring.append(ys[k[-1]] if len(k) else 1.3)
    ring=nd.gaussian_filter1d(np.array(ring),4,mode='wrap');ring=np.minimum(ring,1.345);R3=np.stack([xx,ring,zz],1);kd=cKDTree(R3)
    q=np.stack([X,Y,Z],-1)[:,200:282].reshape(-1,3);d,i=kd.query(q,workers=2);sf=np.full(X.shape,.1,np.float32)
    e=q-R3[i];dv=np.abs(e[:,1]+.45*0);dh=np.hypot(e[:,0],e[:,2]);sf[:,200:282]=(np.hypot(e[:,1]/2.0-.002,dh)-.0052).reshape(X[:,200:282].shape);sf=nd.gaussian_filter(sf,.7)
    def scp(P,N,main): th=np.arctan2(P[:,0],-(P[:,2]-.008))*.06;c=np.tile(hx('#94847f'),(len(P),1));c[np.abs(((th/.0062)%1)-.5)<.17]=hx('#7b6c69');return c
    sc=Part('ściągacz szyi','Tops',shell(sf,[],700,0),scp)
    # --- spodnie ---
    WY=1.052
    def fl(x,y,p,s): return .007*np.exp(-((y-.105)/.040)**2)*z0((y+.014*np.cos(p-.6*s))/.036)+.0045*np.exp(-((y-.49)/.05)**2)*z0((y+.010*np.sin(p))/.037)*(.4+.6*(.5-.5*np.cos(p)))
    lx=curve((0,.074),(.103,.074),(.30,.077),(.52,.078),(.70,.083),(.87,.080));lz=curve((0,.022),(.10,.024),(.30,.026),(.50,.012),(.62,.0),(.87,-.002))
    L=nogawki(g,curve((.04,.060),(.10,.061),(.30,.068),(.50,.071),(.62,.075),(.74,.081),(.86,.082)),curve((.04,.076),(.10,.074),(.30,.074),(.50,.078),(.62,.083),(.76,.092),(.90,.095)),curve((.04,.068),(.10,.068),(.30,.086),(.40,.088),(.50,.080),(.62,.080),(.76,.090),(.90,.098)),cx=lx,cz=lz,top=.90,fald=fl)
    pas_=tubeY(X,Y,Z,cx,curve((.88,-.002),(.95,-.018),(1.02,-.038),(1.07,-.046)),curve((.86,.153),(.90,.150),(.95,.137),(1.01,.118),(1.06,.112)),curve((.86,.095),(.95,.094),(1.02,.088),(1.07,.084)),curve((.86,.100),(.95,.096),(1.02,.080),(1.07,.075)),2.3);pas_=smax(pas_,.90-Y,.03)
    S_=smin(smin(smax(C-.0085,.74-Y,.03),pas_,.02),L,.02);p=Dol(SP,cx=lx,cz=lz);CI=hx('#241a18');LJ=hx('#6b5148');KO=hx('#b9a58c')
    def pas_f(c,P,N,u,y,k):
        c=c.copy();x=P[:,0];b=y>1.005;c[b]=hx('#3d2c27');c[np.abs(y-1.005)<.0011]=CI;c[(np.abs(y-1.044)<.0008)]=LJ
        for xx_ in(-.012,.012):
            for yy in(1.018,1.036): c[(np.hypot(x-xx_,y-yy)<.0048)&(P[:,2]<0)]=hx('#8f8a80');c[(np.hypot(x-xx_,y-yy)<.0014)&(P[:,2]<0)]=CI
        for xs in(.045,.104): c[b&(np.abs(np.abs(x)-xs)<.0065)]=SPc*.82;c[b&(np.abs(np.abs(np.abs(x)-xs)-.0065)<.0008)]=CI
        return c
    SPc=hx(SP);p.fun.append(pas_f)
    R=np.random.default_rng(3)
    for k in(-1,1):
        n=p.n[k];n.c.dash([(.098,.09),(.098,.86)],.0011,LJ,.006,.004);n.c.line([(.098,.09),(.098,.0901)],.0001,CI)
        n.c.line([(-.022,1.003),(-.019,.965),(-.010,.930)],.0022,CI,taper=(1,0));n.fald([(-.018,1.0),(-.014,.955),(-.002,.905)],.006,(1,0))
        n.c.line([(.004,.998),(.010,.955),(.040,.925),(.080,.918)],.0018,CI);n.c.dash([(.008,.992),(.015,.950),(.042,.920),(.080,.913)],.0010,LJ,.005,.004)
        # łata na kolanie
        L_=[(-.050,.585),(.052,.590),(.056,.440),(-.046,.432)] if k<0 else [(-.052,.575),(.046,.582),(.044,.452),(-.056,.446)];col=hx('#6d6a5c') if k<0 else hx('#5d4a3c')
        n.c.poly(L_,col,sm=False);q=np.array(L_+L_[:1]);n.c.line(q,.0016,CI,sm=False);m=q.mean(0);n.c.dash(m+(q-m)*.92,.0019,KO,.0060,.0048)
        for i in range(12): a,e=R.uniform(-.035,.035),R.uniform(.45,.57);n.c.line([(a,e),(a+.012,e+R.uniform(-.004,.004))],.0016,hx('#8a8676') if k<0 else hx('#7a6555'),taper=(0,0))
        for a in(((-.12,.80),(-.075,.765),(-.045,.755),11),((-.12,.62),(-.08,.603),(-.055,.605),9),((.12,.61),(.085,.592),(.060,.596),9),((-.12,.43),(-.07,.408),(-.01,.414),10),((.12,.42),(.075,.402),(.03,.408),8),((.11,.16),(.05,.14),(-.03,.15),11),((-.12,.125),(-.06,.106),(.03,.112),12),((.12,.098),(.07,.085),(.02,.088),8),((-.12,.215),(-.07,.197),(-.03,.203),8),((-.11,.32),(-.08,.27),(-.075,.21),8)): n.fald(a[:3],a[3]/1000,(1,0))
        for a in(((.18,.78),(.14,.75),(.11,.76),11),((-.18,.73),(-.15,.705),(-.125,.71),10),((.185,.52),(.15,.505),(.118,.51),11),((-.185,.49),(-.15,.47),(-.12,.478),10),((.185,.14),(.15,.12),(.12,.128),10),((-.185,.17),(-.15,.152),(-.125,.158),9)): n.fald(a[:3],a[3]/1000,(1,0))
        n.c.line([(-.2,.078),(.2,.078)],.0014,CI,sm=False)
    sp=Part('spodnie','Bottoms',shell(S_,[lambda P:P[:,1]-WY,lambda P:.058-P[:,1]],3700,.0055),p)
    # --- szelki (Accessory) ---
    W2=.0185;A_=smin(K,smax(S_-.0002,Y-1.058,.004),.006)
    xb=curve((1.02,.0),(1.155,.0),(1.20,.022),(1.26,.052),(1.32,.062));xf=curve((1.02,.056),(1.12,.066),(1.24,.066),(1.32,.062));zc=pt.zc
    def tas(P):
        x,y,z=np.abs(P[:,0]),P[:,1],P[:,2];w=ss(-.008,.008,z-zc(y));sk=np.where(y>1.155,.72,1.);return np.where(z>zc(y),np.maximum((np.abs(x-xb(y))*sk)-W2,-9),np.abs(x-xf(y))-W2)
    szu=lambda P:1.012-P[:,1]
    OF=np.where(Y<1.055,.0030,.0030)
    psz=hx(PAS)
    def pszp(P,N,main):
        c=np.tile(psz,(len(P),1));x,y,z=np.abs(P[:,0]),P[:,1],P[:,2];tyl=z>zc(y);u=np.where(tyl,(x-xb(y))*np.where(y>1.155,.72,1),x-xf(y));
        for q_,w_,k_ in((.0125,.0014,'#3b3e48'),(-.0125,.0014,'#3b3e48'),(.0045,.0010,'#2a2c34'),(-.0045,.0010,'#2a2c34')): c[np.abs(u-q_)<w_]=hx(k_)
        e=np.abs(u)>W2-.0030-.0016*np.sin(y*900)*np.sin(y*370+x*50);c[e&(np.sin(y*1300)>-.2)]=hx('#4a4a50') # strzępione brzegi
        kr=(~tyl)&(np.abs(y-1.150)<.0125);c[kr]=hx('#7d838c');c[kr&(np.abs(y-1.150)<.0065)&(np.abs(u)<.0135)]=psz;c[(~tyl)&(np.abs(np.abs(y-1.150)-.0125)<.0010)]=hx('#0a0a0c')
        c[~main]*=.7;return c
    sze=Part('szelki','Accessory',shell(A_-.0042,[tas,szu,lambda P:P[:,1]-1.335],1500,.0032),pszp)
    lat=inpoly([(-.030,1.190),(.030,1.190),(.0195,1.138),(-.0195,1.138)]);krz=Part('szew szelek','Accessory',shell(A_-.0070,[lambda P:lat(P[:,0],P[:,1]),lambda P:zc(P[:,1])-P[:,2]],160,.003),lambda P,N,main:np.where((np.abs(lat(P[:,0],P[:,1])+.005)<.0011)[:,None],hx('#8a7f70'),hx('#22242b'))*np.where(main[:,None],1,.6),px=1.4)
    # pomarańczowa klamra pasa na lędźwiach
    kb=(-.026,.026,1.030,1.092);box=lambda P,m=0:np.maximum(np.abs(P[:,0])-(.0265-m),np.abs(P[:,1]-1.066)-(.0290-m))
    rog=lambda P:np.hypot(np.maximum(np.abs(P[:,0])-.0185,0),np.maximum(np.abs(P[:,1]-1.066)-.0210,0))-.0080
    def kl(P,N,main):
        c=np.tile(hx(POM),(len(P),1));x,y=P[:,0],P[:,1];s=(y<1.060)&(np.abs(x)<.0165);c[np.abs(np.maximum(np.abs(x)-.0165,np.abs(y-1.0475)-.0095))<.0011]=hx('#7a2a0a');c[(y>1.0790)&(y<1.0850)&(np.abs(x)<.0175)]=hx('#1a1a1e');c[(rog(P)>-.0022)]=hx('#b8450f');c[(np.abs(x+.010)<.0035)&(np.abs(y-1.071)<.0018)]=hx('#ffd9b8');c[~main]*=.62;return c
    kla=Part('klamra','Accessory',shell(smin(A_,A_,.001)-.0115,[rog,lambda P:zc(P[:,1])-P[:,2]],300,.009),kl,px=1.6)
    # rzemień na lewym nadgarstku
    a=np.abs(X);ar=(np.hypot(Y-ACy(a),Z-ACz(a))).astype(np.float32);rz=nd.gaussian_filter(F,1.)-.0035
    def rzp(P,N,main): c=np.tile(hx('#5a3a26'),(len(P),1));u=np.abs(P[:,0]);c[np.abs(np.abs(u-.503)-.0070)<.0009]=hx('#c9a77a');w=phi_r(P)*RR;c[(np.abs(w+.012)<.0055)]=hx('#8f8a80');c[(np.abs(w+.012)<.0028)&(np.abs(u-.503)<.0055)]=hx('#5a3a26');c[~main]*=.6;return c
    rze=Part('rzemień','Accessory',shell(rz,[lambda P:np.abs(P[:,0]+.503)-.0100],260,.003),rzp,px=1.4)
    BF=buty(g,.17,.030,.012,czub=.006,sz=.008);K_=hx('#2b2622')
    def bp(P,N,main):
        c=np.tile(K_,(len(P),1));y=P[:,1];z=P[:,2];x=np.abs(P[:,0])-.047;s=y<.0305;c[s]=hx('#57493c');c[s&(((z/.013)%1)<.32)&(y<.013)]=hx('#2f2720');c[np.abs(y-.0315)<.0014]=hx('#b08a4a');c[(z<-.092)&(y>.033)]=hx('#4a433d');c[(np.abs(z+.108-.6*np.abs(x))<.0022)&(np.abs(x)<.016)&(y>.035)]=hx('#8a7d6c');c[(np.abs(z+.092)<.0012)&(y>.033)]=K_*.4
        for z0_ in(-.032,-.044,-.056,-.068,-.080): c[(np.abs(z-z0_-.25*np.abs(x))<.0020)&(np.abs(x)<.017)&(y>.045)]=hx('#a08a5e')
        c[(np.abs(np.abs(x)-.0205)<.0010)&(z<-.02)&(z>-.090)&(y>.045)]=K_*.4;c[(np.abs(z-.014)<.0011)&(y>.033)]=K_*.4;c[~main&~s]*=.6;return c
    bu=Part('buty','Shoes',shell(BF,[lambda P:P[:,1]-.150],2000,.004),bp)
    kryje=[(K,lambda P:(P[:,1]>HEMK+.006)&(np.abs(P[:,0])<SX-.010)&(P[:,1]<1.298)),(S_,lambda P:(P[:,1]>.07)&(P[:,1]<WY-.01)),(BF,lambda P:P[:,1]<.13)]
    return [dz,denka(K,DZ),sc,sp,sze,krz,kla,rze,bu,porty()],kryje
