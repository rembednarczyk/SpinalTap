"""B. Pasy z wraku, po poprawkach: luźna dzianina z granatowymi ściągaczami, jeden skośny pas z auta z pomarańczową klamrą i saszetką kurierską, węższe spodnie z niższym stanem."""
from kroj_po import *
POM='#f0641e';DZ='#b9a18b';SP='#46352f';GR='#26244c';PAS='#1b1b21'
SX=.424;HEM=.918;WY=.962
def buduj():
    F,g=pola_po(.014);X,Y,Z=g;C=closed(F,.08,1.4);cx=lambda y:0*y;z0=lambda t:np.abs((t%1)*2-1)**1.4
    tr=tubeY(X,Y,Z,cx,curve((.90,-.004),(.97,-.018),(1.05,-.028),(1.12,-.026),(1.2,-.012),(1.3,.008)),curve((.90,.136),(.95,.139),(1.02,.129),(1.10,.126),(1.18,.131),(1.24,.129),(1.32,.09)),curve((.90,.098),(.96,.108),(1.05,.107),(1.13,.108),(1.18,.107),(1.25,.082),(1.32,.055)),curve((.90,.092),(.96,.096),(1.05,.082),(1.12,.081),(1.2,.077),(1.32,.055)),2.4);tr=smax(tr,Y-1.263,.03)
    def fr(x,p):
        a=np.abs(x);inn=.5-.5*np.cos(p);return .0060*np.exp(-((a-.388)/.024)**2)*(z0((a+.010*np.sin(p+.7))/.0205))+.0026*np.exp(-((a-.320)/.030)**2)*z0((a+.010*np.cos(p))/.028)*(.3+.7*inn)
    sl=rekaw(g,curve((.10,.0460),(.14,.0475),(.20,.0430),(.33,.0385),(.38,.0385),(.410,.0375),(.44,.0360)),fald=fr);K=(smin(smin(C-.0070,tr,.02),sl,.016)+.0060*(1-ss(.944,.962,Y))).astype(np.float32)
    # --- spodnie: niższy stan, węższe w biodrach i u dołu ---
    def fl(x,y,p,s): return .0055*np.exp(-((y-.120)/.034)**2)*z0((y+.014*np.cos(p-.6*s))/.036)+.0028*np.exp(-((y-.49)/.05)**2)*z0((y+.010*np.sin(p))/.037)*(.4+.6*(.5-.5*np.cos(p)))
    lx=curve((0,.060),(.103,.060),(.30,.066),(.52,.072),(.70,.079),(.87,.078));lz=curve((0,.026),(.10,.028),(.30,.028),(.50,.012),(.62,.0),(.87,-.002))
    L=nogawki(g,curve((.04,.046),(.10,.0475),(.30,.056),(.50,.063),(.62,.069),(.74,.075),(.86,.076)),curve((.04,.056),(.10,.055),(.30,.060),(.50,.070),(.62,.077),(.76,.086),(.90,.090)),curve((.04,.050),(.10,.050),(.24,.070),(.34,.080),(.42,.085),(.50,.076),(.62,.073),(.76,.083),(.90,.092)),cx=lx,cz=lz,top=.90,fald=fl)
    S_=smin(smax(C-.0055,.74-Y,.03),L,.02)
    K=smin(K,smax(smax(S_-.0075,.905-Y,.006),Y-.975,.010),.010).astype(np.float32)
    def otw(P): r=np.hypot(P[:,0]/.056,(P[:,2]-.008)/np.where(P[:,2]<.008,.0485,.047));return np.where(P[:,1]>1.27,(1-r)*.05,-.05)
    pt=Gora(DZ,ax=lambda y:np.where(y<1.13,.30,.1235));f,b=pt.f,pt.b;L1=hx('#8c755a');RB=hx(GR);RL=hx('#4b4878')
    def prazki(col,P,N,sl,fr):
        col=col.copy();x,y,z=P.T;a=np.abs(x);w=phi_r(P)*RR;k=~sl;th=np.where(k,np.arctan2(x,-(z-pt.zc(y)))*.115,w);rb=(np.abs(((th/.0125)%1)-.5)<.10);m=sl&(a>SX-.036);h=k&(y<.956);col[rb&~m]=hx('#a48c77')
        col[m]=RB;col[m&(np.abs(((w/.0085)%1)-.5)<.15)]=RL;col[h]=RB;col[h&(np.abs(((th/.0095)%1)-.5)<.15)]=RL;col[np.abs(a-(SX-.036))<.0013]=RB*.5;col[k&(np.abs(y-.956)<.0013)]=RB*.5;return col
    pt.fun.append(prazki)
    f.fald([(.125,1.190),(.100,1.170),(.070,1.166)],.013,(1,0));f.fald([(-.125,1.165),(-.105,1.146),(-.080,1.144)],.013,(1,0));f.fald([(.135,1.030),(.10,1.012),(.055,1.018)],.013,(1,0));f.fald([(-.135,.995),(-.095,.980),(-.040,.986)],.013,(1,0))
    b.fald([(-.128,1.175),(-.10,1.155),(-.070,1.155)],.013,(1,0));b.fald([(.132,1.120),(.108,1.100),(.080,1.100)],.012,(1,0));b.fald([(-.135,1.005),(-.105,.988),(-.075,.990)],.012,(1,0));b.fald([(.137,.990),(.115,.978),(.098,.980)],.011,(1,0))
    for s in(-1,1):
        for x,w,a,e in((.150,.013,-.13,-.05),(.312,.012,-.135,-.03),(.338,.012,.14,.03),(.372,.0065,-.13,.04)): pt.r[s].fald([(x,a),(x+.007,(a+e)/2),(x-.003,e)],w,(1,0))
    dz=Part('dzianina','Tops',shell(K,[lambda P:HEM-P[:,1],lambda P:np.abs(P[:,0])-SX,lambda P:np.where(np.abs(P[:,0])<.075,P[:,1]-(1.320+.22*(P[:,2]-.02)),-.05),otw],4400,.0045),pt)
    # ściągacz przy szyi: rulon wzdłuż dekoltu
    t=np.linspace(-np.pi,np.pi,240,endpoint=False);ring=[];zz=.008-np.where(np.cos(t)>0,.0545,.0475)*np.cos(t);xx=.0565*np.sin(t);ys=np.linspace(1.22,1.36,281)
    for x,z in zip(xx,zz): v_=at(K,np.stack([np.full(281,x),ys,np.full(281,z)],1));k=np.nonzero(v_<0)[0];ring.append(ys[k[-1]] if len(k) else 1.3)
    ring=nd.gaussian_filter1d(np.array(ring),5,mode='wrap');ring=np.minimum(ring,1.338);R3=np.stack([xx,ring,zz],1);kd=cKDTree(R3);sy=(Y[0,:,0]>=.98)
    q=np.stack([X,Y,Z],-1)[:,sy].reshape(-1,3);d,i=kd.query(q,workers=2);sf=np.full(X.shape,.1,np.float32);e=q-R3[i];sf[:,sy]=(np.hypot(e[:,1]/2.0-.002,np.hypot(e[:,0],e[:,2]))-.0054).reshape(X[:,sy].shape);sf=nd.gaussian_filter(sf,.7)
    def scp(P,N,main): th=np.arctan2(P[:,0],-(P[:,2]-.008))*.06;c=np.tile(RB,(len(P),1));c[np.abs(((th/.0085)%1)-.5)<.15]=RL;return c
    sc=Part('ściągacz szyi','Tops',shell(sf,[],700,0),scp)
    p=Dol(SP,cx=lx,cz=lz);CI=hx('#231a18');LJ=hx('#7c6152')
    R=np.random.default_rng(3)
    for k in(-1,1):
        n=p.n[k];n.c.line([(-.024,.905),(-.010,.872),(.03,.846),(.078,.840)],.0020,CI);n.c.dash([(-.020,.897),(-.005,.866),(.033,.840),(.078,.834)],.0012,LJ,.006,.004)
        L_=[(-.050,.585),(.052,.590),(.056,.440),(-.046,.432)] if k<0 else [(-.052,.575),(.046,.582),(.044,.452),(-.056,.446)];col=hx('#3a3868') if k<0 else hx('#6b5444')
        n.c.poly(L_,col,sm=False);q=np.array(L_+L_[:1]);n.c.line(q,.0020,CI,sm=False);m=q.mean(0);n.c.dash(m+(q-m)*.91,.0024,hx('#c9b79a'),.0075,.0055)
        for a in(((-.12,.80),(-.085,.775),(-.065,.770),10),((.12,.61),(.085,.592),(.060,.596),9),((-.12,.40),(-.07,.386),(-.01,.392),10),((-.12,.145),(-.06,.128),(.03,.133),11),((.11,.185),(.05,.168),(-.02,.176),9)): n.fald(a[:3],a[3]/1000,(1,0))
        for a in(((.18,.78),(.14,.755),(.118,.76),11),((.185,.52),(.15,.505),(.118,.51),11),((-.185,.49),(-.15,.47),(-.12,.478),10),((.185,.150),(.15,.134),(.12,.140),9)): n.fald(a[:3],a[3]/1000,(1,0))
        n.c.line([(-.2,.098),(.2,.098)],.0018,CI,sm=False)
    sp=Part('spodnie','Bottoms',shell(S_,[lambda P:P[:,1]-WY,lambda P:.080-P[:,1]],3300,.0055),p)
    # --- jeden pas z auta, skośnie: lewy bark -> prawe biodro; szerokość 4,7 cm jak w aucie ---
    PS=np.array([-.086,1.31]);PH=np.array([.136,.985]);d=(PH-PS)/np.linalg.norm(PH-PS);n=np.array([-d[1],d[0]]);n=n if n[1]>0 else -n;W2=.0235;zc=pt.zc
    A_=smin(K,smin(C-.0070,tr,.02),.004)
    def odl(P):
        s=(P[:,:2]-PS)@n;G=grad(A_,P);nt=np.sqrt(np.maximum(1-(G[:,:2]@n)**2,.30));return s/nt
    def psp(P,N,main):
        c=np.tile(hx(PAS),(len(P),1));u=odl(P)
        for q_ in(-.0150,.0150): c[np.abs(u-q_)<.0019]=hx('#50525e')
        c[~main]*=.7;return c
    reka=lambda P:np.abs(P[:,0])-.1335-.03*(P[:,1]<1.12)
    pas_=Part('pas','Accessory',shell(A_-.0036,[lambda P:np.abs(odl(P))-W2,lambda P:np.where(np.abs(P[:,2]-.0)<.2,.955-P[:,1],1),reka],1500,.0030,minA=2e-3),psp)
    lok=lambda P,q0:((P[:,:2]-PS)@d-q0,(P[:,:2]-PS)@n)
    def rbox(u,v,a,b_,r): return np.hypot(np.maximum(np.abs(u)-a+r,0),np.maximum(np.abs(v)-b_+r,0))-r
    Q0=.066
    def klp(P,N,main):
        u,v=lok(P,Q0);c=np.tile(hx(POM),(len(P),1));e=rbox(u,v,.0285,.0265,.006);c[e>-.0026]=hx('#a83f10');c[(np.abs(u+.0170)<.0025)&(np.abs(v)<.0185)]=hx('#1a1a1e');c[np.abs(np.maximum(np.abs(u-.0060)-.0110,np.abs(v)-.0135))<.0012]=hx('#7a2a0a');c[~main]*=.62;return c
    kla=Part('klamra','Accessory',shell(A_-.0095,[lambda P:rbox(*lok(P,Q0),.0285,.0265,.006),lambda P:P[:,2]-.0],300,.0075),klp,px=1.6)
    # --- płaska saszetka kurierska na lędźwiach, kabury zostają wolne ---
    CX,CY=.022,1.018;sbx=lambda P,m=0:rbox(P[:,0]-CX,P[:,1]-CY,.080-m,.058-m,.014);e2=(np.hypot(np.maximum(np.abs(X-CX)-.066,0),np.maximum(np.abs(Y-CY)-.044,0))-.014).astype(np.float32);SF=A_-(.0065+.0170*ss(.0,.014,-e2)).astype(np.float32)
    SA=hx('#2f2d5a');lg=Canvas2(-.15,.15,.90,1.14,2600);paczka(lg,CX+.040,CY-.018,.0210,hx('#1c1b39'),hx('#d6cbb6'))
    def sap(P,N,main):
        c=np.tile(SA,(len(P),1));x,y=P[:,0]-CX,P[:,1]-CY;e=sbx(P);c[e>-.0030]=hx('#1c1b39');k=np.abs(y-.018)<.0030;c[k]=hx('#14131f');c[k&(np.abs(y-.018)<.0010)]=hx('#8f97a6');c[(np.abs(y+.004)<.0012)&(np.abs(x)<.074)]=hx('#1c1b39')
        c[(np.abs(x+.056)<.0050)&(y<.020)&(y>-.006)]=hx(POM);c=lg.over(c,P[:,0],P[:,1]);c[~main]*=.75;return c
    sas=Part('saszetka','Accessory',shell(SF,[lambda P:sbx(P),lambda P:zc(P[:,1])-P[:,2]],760,.004),sap,px=1.3)
    # strzępiony, urwany koniec pasa pod saszetką
    TX=-.030;zab=np.random.default_rng(12).uniform(-.0045,.0045,20);dn=lambda P:.892+np.interp(P[:,0],np.linspace(TX-.023,TX+.023,20),zab)*1.3
    def og(P,N,main): c=np.tile(hx(PAS),(len(P),1));u=P[:,0]-TX;c[np.abs(np.abs(u)-.0150)<.0019]=hx('#50525e');c[((P[:,1]-dn(P))<.017)&(np.sin(P[:,0]*2300)>-.1)]=hx('#8f8f98');c[~main]*=.7;return c
    BZ=smin(A_,S_-.0040,.004);kon=Part('koniec pasa','Accessory',shell(BZ-.0050,[lambda P:np.abs(P[:,0]-TX)-W2,lambda P:dn(P)-P[:,1],lambda P:P[:,1]-.985,lambda P:zc(P[:,1])-P[:,2]],260,.0025),og,px=1.3)
    # rzemień na lewym nadgarstku
    rz=nd.gaussian_filter(F,1.)-.0035
    def rzp(P,N,main): c=np.tile(hx('#5a3a26'),(len(P),1));u=np.abs(P[:,0]);c[np.abs(np.abs(u-.503)-.0070)<.0009]=hx('#c9a77a');w=phi_r(P)*RR;c[(np.abs(w+.012)<.0055)]=hx('#8f8a80');c[(np.abs(w+.012)<.0028)&(np.abs(u-.503)<.0055)]=hx('#5a3a26');c[~main]*=.6;return c
    rze=Part('rzemień','Accessory',shell(rz,[lambda P:np.abs(P[:,0]+.503)-.0100],260,.003),rzp,px=1.4)
    BF=buty_po(g,.17,.030,.012,czub=.006,sz=.008);K_=hx('#2f2723')
    def bp(P,N,main):
        c=np.tile(K_,(len(P),1));y=P[:,1];z=P[:,2];x=np.abs(P[:,0])-.047;s=y<.0305;c[s]=hx('#6a5a4a');c[s&(((z/.017)%1)<.32)&(y<.013)]=hx('#3a3028');c[(z<-.092)&(y>.033)]=hx('#4a433d');c[np.abs(y-.0320)<.0016]=K_*.4
        for z0_ in(-.034,-.049,-.064,-.079): c[(np.abs(z-z0_-.25*np.abs(x))<.0023)&(np.abs(x)<.017)&(y>.045)]=hx('#a99468')
        c[(np.abs(z+.092)<.0013)&(y>.033)]=K_*.4;c[(np.abs(z-.014)<.0012)&(y>.033)]=K_*.4;c[~main&~s]*=.6;return c
    bu=Part('buty','Shoes',shell(BF,[lambda P:P[:,1]-.160],2000,.004),bp)
    kryje=[(K,lambda P:(P[:,1]>HEM+.008)&(np.abs(P[:,0])<SX-.010)&(P[:,1]<1.298)),(S_,lambda P:(P[:,1]>.095)&(P[:,1]<WY-.01)),(BF,lambda P:P[:,1]<.14),pod_spodem(.62,1.0)]
    return [dz,przedluz(K,pt),sc,sp,pas_,kla,sas,kon,rze,bu,porty()],kryje
