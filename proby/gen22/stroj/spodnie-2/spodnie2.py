"""Spodnie robocze szyte na figurę i osobne ochraniacze kolan. Bryła liczona z ciała (nie z rur), krok przy ciele, kolana i podudzia luźniejsze."""
from kroj_po import *
POM='#f0641e';PCI='#a83f10';SP='#6a5f53';NIC=hx('#cdbfa6')
KROK=.807          # wysokość kroku spodni (ciało: 0,820)
STAN=.984          # górny brzeg pod kurtką
KOL=.518           # staw kolana
YG=(.578,.640);YD=(.446,.398) # pasek nad i pod zgięciem: wysokość z boku i z tyłu
CI=hx('#2e2a28');JAS_=hx('#8d8172');CP=hx('#50483f')
def segd(x,y,pts):
    d=np.full(np.shape(x),1e9)
    for (a,b),(c,e) in zip(pts[:-1],pts[1:]): t=np.clip(((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2+1e-12),0,1);d=np.minimum(d,np.hypot(x-a-t*(c-a),y-b-t*(e-b)))
    return d
def ypas(q,phi): t=ss(1.0,2.6,np.abs(phi));return q[0]+(q[1]-q[0])*t
z_=lambda t:np.abs((t%1)*2-1)**1.5
def noga_pol(F,g,scisk=True):
    X,Y,Z=g;up=F[:,:,:]
    o=None;luz=curve((.40,.010),(.52,.0085),(.60,.0075),(.70,.0065),(.80,.0060),(.90,.0060))
    P1=closed(np.maximum(F,-X),.034,1.1);P2=P1[::-1] if np.abs(F-F[::-1]).max()<.02 else closed(np.maximum(F,X),.034,1.1)
    r=[]
    for s,C in((1,P1),(-1,P2)):
        dx=s*X-LCx(Y);dz=Z-LCz(Y);ph=np.arctan2(dx,-dz);ty=ss(1.0,1.9,np.abs(ph));f=luz(Y)
        # fałdy: pod pośladkiem, w pachwinie, nad i pod kolanem z tyłu
        f=f+.0034*np.exp(-((Y-.782+.10*(np.abs(X)-.07))/.0085)**2)*ss(1.7,2.3,np.abs(ph))*np.exp(-((np.abs(X)-.070)/.034)**2)
        f=f+.0026*np.exp(-((Y-.815+.55*(np.abs(X)-.05))/.007)**2)*(Z<-.03)*np.exp(-((np.abs(X)-.060)/.026)**2)
        f=f+.0030*z_((Y+.012*np.cos(ph+.6*s))/.026)*np.exp(-((Y-.520)/.030)**2)*ty
        C=C-f
        if scisk:
            for q in(YG,YD): d=Y-ypas(q,ph);C=C+(.0050*np.exp(-(d/.011)**2)-.0040*(np.exp(-((d-.025)/.010)**2)+np.exp(-((d+.025)/.010)**2))*(.35+.65*z_((ph*1.3+s*.2)/.9+.3*np.sign(d))))*ty
        r.append(np.where(s*X>=0,C,.2))
    return np.minimum(r[0],r[1]).astype(np.float32)
def rura(g,scisk=True):
    """Podudzie: od kolana luźniej do ściągacza."""
    def fl(x,y,p,s):
        o=.0045*np.exp(-((y-.262)/.024)**2)*z_((y+.012*np.cos(p-.6*s))/.030)
        if scisk:
            d=y-ypas(YD,p);ty=ss(1.0,1.9,np.abs(p));o=o-.0055*np.exp(-(d/.011)**2)*ty+.0040*(np.exp(-((d-.025)/.010)**2)+np.exp(-((d+.025)/.010)**2))*ty*(.35+.65*z_((p*1.3+s*.2)/.9+.3*np.sign(d)))
        return o
    return nogawki(g,curve((.14,.0380),(.200,.0385),(.214,.0390),(.228,.0460),(.30,.0500),(.40,.0525),(.50,.0490),(.56,.047)),curve((.14,.0395),(.200,.0400),(.214,.0405),(.228,.048),(.30,.052),(.40,.054),(.50,.056),(.56,.055)),curve((.14,.041),(.200,.0455),(.214,.0465),(.228,.058),(.32,.0655),(.40,.0665),(.50,.0560),(.56,.055)),cx=curve((0,.050),(.103,.051),(.22,.056),(.30,.058),(.52,.060)),top=.53,fald=fl)
def most(C,g):
    """Tkanina przerzucona nad doliną pośrodku tyłu: profil z(x) dociągnięty do swojej otoczki, w górze prawie cały, niżej część."""
    X,Y,Z=g;x,y,z=[np.asarray(q).ravel() for q in(X[:,0,0],Y[0,:,0],Z[0,0,:])]
    iz=len(z)-1-np.argmax((C<0)[:,:,::-1],2);ma=(C<0).any(2);j=np.minimum(iz,len(z)-2);I,K=np.ogrid[:len(x),:len(y)];c0=C[I,K,j];c1=C[I,K,j+1]
    zb=z[j]+(z[1]-z[0])*np.clip(c0/(c0-c1-1e-9),0,1);d=np.zeros_like(zb);w=np.abs(x)<.095
    for k in np.nonzero((y>.78)&(y<1.02))[0]:
        m=np.nonzero(w&ma[:,k]&(zb[:,k]>.02))[0]
        if len(m)<5: continue
        h=[]
        for i in m:
            while len(h)>1 and (zb[h[-1],k]-zb[h[-2],k])*(x[i]-x[h[-1]])<=(zb[i,k]-zb[h[-1],k])*(x[h[-1]]-x[h[-2]]): h.pop()
            h.append(i)
        d[m,k]=np.interp(x[m],x[h],zb[h,k])-zb[m,k]
    d*=curve((.78,0.),(.81,.22),(.85,.50),(.885,.80),(.91,.95),(1.02,.95))(y)[None];d=nd.gaussian_filter(d,1.5)
    return (C-d[:,:,None]*ss(.0,.05,Z)).astype(np.float32)
def pole(F,g,scisk=True):
    X,Y,Z=g;C=most(closed(F,.070,1.2),g);a=np.abs(X)
    ro=.0022*np.exp(-(X/.010)**2)*ss(.80,.83,Y)*(1-ss(.885,.915,Y))*ss(.02,.05,Z) # szew siedzeniowy: płytka dolina, materiał nie wchodzi głębiej
    gora=smax(C-.0062+ro,KROK+.0-Y+.30*np.maximum(np.abs(Z)-.045,0)*0,.014);L=smin(noga_pol(F,g,scisk),rura(g,scisk),.014);D=smin(gora,L,.010)
    sz=np.minimum(.0042,(KROK-Y)*.30)+np.minimum(1.7*(Z-.004)**2,.016)*(1-ss(KROK-.045,KROK+.005,Y));return smax(D,sz-a,.004).astype(np.float32)
def spodnie(F,J,g):
    X,Y,Z=g;D0=pole(F,g,False);D_=pole(F,g,True);pod=np.where(Y>.925,J+.0045,-1.);D_=smax(D_,pod.astype(np.float32),.004);DN_=nd.gaussian_filter(D_,1.5);p=Dol(SP)
    def tony(c,P,N,u,y,k):
        x,z=P[:,0],P[:,2];a=np.abs(x);c=c.copy();r=y<.214;c[r]=hx('#2a2728');c[r&(np.sin(u/.06*22)>.2)]=hx('#3d393a');c[np.abs(y-.214)<.0014]=CI
        n=szum(u/.02,y/.02,81);c[(y>.2150)&(y<.2185+.006*np.clip(n-.5,0,1))]=JAS_
        t=(z>.012)&(y>.70);sz=hx(SP)*.62;st=hx('#887b6b')
        # karczek w kształt litery V, zaszewki, szew siedzeniowy z podwójną nitką
        kv=[(0,.8560),(.055,.8680),(.105,.8800),(.170,.8860)];d=segd(a,y,kv);c[t&(d<.0011)]=CI;d2=segd(a,y-.0045,kv);c[t&(d2<.0006)&(np.sin(a*2*np.pi/.006)>-.3)]=st
        for q in([(.050,.902),(.056,.8740)],): c[t&(segd(a,y,q)<.0009)]=sz
        c[(z>0)&(y>KROK-.002)&(np.abs(a-.0042)<.0006)&(np.sin(y*2*np.pi/.006)>-.3)]=st
        # kieszenie tylne: lekko skośne, zwężane do dołu, dół w szpic, idą za kształtem pośladka
        kq=np.array([(.032,.8515),(.103,.8610),(.0985,.7930),(.0660,.7770),(.0375,.7850)]);e=-inpoly(kq)(a,y);m=t&(e>-.0012);c[m&(e<.0010)]=CI;c[m&(np.abs(e-.0042)<.0006)&(np.sin((a+y)*2*np.pi/.0055)>-.3)]=st
        h=kq[0,1]+(a-kq[0,0])*(kq[1,1]-kq[0,1])/(kq[1,0]-kq[0,0])-y;c[m&(e>.001)&(np.abs(h-.0125)<.0006)]=sz
        c[m&(e>.001)&(e<.0010+.0040*np.clip(szum(a/.012+k*9,y/.012,83)-.55,0,1)*2)&(h>.004)]=JAS_
        return c
    p.fun+=[tony]
    for k in(-1,1):
        n=p.n[k];n.los=None
        n.c.line([(-.028,.900),(-.012,.868),(.03,.846),(.078,.840)],.0020,CI) # kieszeń z przodu
        n.c.line([(-.20,.246),(.20,.246)],.0125,CP,sm=False);n.c.line([(.052,.246),(.086,.246)],.0150,hx('#4d4743'),sm=False);n.c.line([(.0605,.2405),(.0605,.2515)],.0022,hx('#8b8d92'),sm=False)
        # pachwina: dwie krótkie fałdy od kroku na zewnątrz
        n.fald([(-.066,.812),(-.040,.820),(-.012,.836)],.0075,(1,0));n.fald([(-.070,.792),(-.048,.796),(-.026,.806)],.0060,(1,0))
        # pod pośladkiem: łuk i druga, krótsza
        n.fald([(-.158,.776),(.172,.764),(.135,.774)][1:] ,.0070,(0,0));n.fald([(-.186,.766),(-.165,.770),(-.142,.784)],.0080,(0,1));n.fald([(.187,.744),(.165,.742),(.146,.748)],.0060,(0,0))
        # pod kolanem i przy paskach
        n.fald([(.184,.530),(.155,.520),(.125,.526)],.009,(0,0));n.fald([(-.184,.512),(-.150,.504),(-.120,.510)],.009,(0,0))
        for q,s_ in((YG,1),(YD,1)):
            for j,ph in enumerate((1.45,1.95,2.45,2.95,-2.75,-2.25,-1.75)):
                y0=float(ypas(q,np.array(ph)));u=ph*.06;h=(.020,.028,.017,.025,.019,.027,.018)[(j+k)%7];n.fald([(u,y0+.010),(u+.002,y0+.010+h*.5),(u+.007*(-1)**j,y0+.010+h)],.0055,(1,0));n.fald([(u+.012,y0-.010),(u+.011,y0-.010-h*.45),(u+.004*(-1)**j,y0-.010-h*.85)],.0050,(1,0))
        n.fald([(-.09,.318),(-.05,.300),(.0,.302)],.011,(1,0));n.fald([(.12,.300),(.08,.286),(.04,.288)],.010,(1,0))
    n=p.n[-1];q=[(.058,.756),(.128,.756),(.128,.642),(.058,.642),(.058,.756)];n.c.line(q,.0020,CI,sm=False);n.c.line([(.058,.730),(.093,.720),(.128,.730)],.0020,CI,sm=False)
    dol=[Part('spodnie','Bottoms',shell(D_,[lambda P:P[:,1]-STAN,lambda P:.150-P[:,1]],4200,.005,FN=DN_),p)]
    normalne_nog(dol[0],D_,DN_,g)
    # prawe udo: otwarta kieszeń na skaner (pusta) z paskiem, 3 cm wyżej niż dawniej, nad paskiem ochraniacza
    dk=.057;kk=inpoly([(.050,.706+dk),(.104,.686+dk),(.110,.580+dk),(.101,.566+dk),(.055,.566+dk),(.047,.580+dk)])
    def ks(P): u,y,k=p.uw(P);return np.where(k>0,kk(u,y),.05)
    def ksp(P,N,main):
        u,y,k=p.uw(P);c=np.tile(CP*1.05,(len(P),1));e=-kk(u,y);g_=.706+dk-.37*(u-.050)-y;c[g_<.0205]=hx('#121113');c[np.abs(g_-.0205)<.0016]=JAS_;c[(np.abs(e-.0048)<.0008)&(g_>.021)]=hx('#24201f')
        t=np.abs(u-.078)<.0085;y2=.622+dk;c[t&(y>y2)]=hx('#4d4743');c[(np.abs(np.abs(u-.078)-.0085)<.0008)&(y>y2)]=hx('#24201f');r=np.hypot(u-.078,y-y2-.009);c[r<.0046]=hx('#8b8d92');c[~main]=hx('#211e1d');return c
    kie=panel(D_,.0095,[ks],420,'Bottoms',ksp,'kieszeń na skaner',.010,FN=DN_,px=1.3)
    # pas i klamra bez zmian
    Yb=.9145;TA=hx('#1b1b21');R=np.random.default_rng(12);zab=R.uniform(-.0045,.0045,20)
    def tp(P,N,main):
        c=np.tile(TA,(len(P),1));u=P[:,1]-Yb
        for q_ in(-.0125,.0125): c[np.abs(u-q_)<.0016]=hx('#4a4c57')
        c[~main]*=.7;return c
    ta=Part('pas','Accessory',shell(D_-.0032,[lambda P:np.abs(P[:,1]-Yb)-.0195],900,.003,FN=DN_),tp)
    kx=-.052;box=lambda P,x,y,a,b_,r:np.hypot(np.maximum(np.abs(P[:,0]-x)-a+r,0),np.maximum(np.abs(P[:,1]-y)-b_+r,0))-r
    def kl(P,N,main):
        c=np.tile(hx(POM),(len(P),1));x,y=P[:,0]-kx,P[:,1]-Yb;e=box(P,kx,Yb,.0215,.0240,.006);c[e>-.0024]=hx(PCI);c[(np.abs(x+.0115)<.0022)&(np.abs(y)<.0150)]=hx('#1a1a1e');c[np.abs(np.maximum(np.abs(x-.0040)-.0085,np.abs(y)-.0120))<.0011]=hx('#7a2a0a');c[~main]*=.62;return c
    kla=Part('klamra','Accessory',shell(D_-.0085,[lambda P:box(P,kx,Yb,.0215,.0240,.006),lambda P:P[:,2]],260,.007),kl,px=1.6)
    tx=-.082;dn=lambda P:.832+np.interp(P[:,0],np.linspace(tx-.02,tx+.02,20),zab)*1.3
    def og(P,N,main): c=tp(P,N,main);u=P[:,0]-tx;c[:]=TA;c[np.abs(np.abs(u)-.0125)<.0016]=hx('#4a4c57');f_=(P[:,1]-dn(P));c[(f_<.016)&(np.sin(P[:,0]*2600)>-.1)]=hx('#8f8f98');c[~main]*=.7;return c
    kon=Part('koniec pasa','Accessory',shell(D_-.0048,[lambda P:np.abs(P[:,0]-tx)-.0185,lambda P:dn(P)-P[:,1],lambda P:P[:,1]-(Yb+.014),lambda P:P[:,2]],240,.0025),og,px=1.3)
    return dol+[kie],D_,[ta,kla,kon]+ochraniacze(D_,D0,DN_,p,g)
def normalne_nog(p,D_,DN_,g):
    """Normalne poniżej kroku liczone osobno dla każdej nogi: wspólne pole uśrednia obie nogi i wewnętrzna strona uda dostawała normalne bokiem do kamery (szare plamy)."""
    X,Y,Z=g;x,y,z=p.P.T;N=grad(DN_,p.P,.007);t=ss(KROK-.030,KROK+.012,y)[:,None]
    for s in(-1,1):
        k=np.nonzero((np.sign(x)==s)&(y<KROK+.012))[0];FL=nd.gaussian_filter(np.maximum(D_,-s*X).astype(np.float32),1.4);n=grad(FL,p.P[k],.006);N[k]=N[k]*t[k]+n*(1-t[k])
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;y3=y[p.T];brzeg=(~p.main)&((y3.min(1)<.156)|(y3.max(1)>STAN-.008));m=np.ones(len(p.P),bool);m[np.unique(p.T[brzeg])]=False;p.N[m]=N[m];p.main=~brzeg
def ochraniacze(D_,D0,DN_,p,g):
    """Osobne ochraniacze: miękka podkładka, twarda czasza, dwa paski dookoła nogi z klamrą po zewnętrznej stronie."""
    X,Y,Z=g;U=np.where(X<0,-1,1);ug=np.arctan2(np.abs(X)-LCx(Y),-(Z-LCz(Y))).astype(np.float32)*.06
    pod=inpoly([(-.046,.590),(.052,.590),(.066,.578),(.068,.556),(.060,.520),(.066,.470),(.064,.446),(.044,.430),(-.040,.430),(-.056,.446),(-.058,.470),(-.052,.520),(-.060,.556),(-.058,.578)])
    cz=inpoly([(-.034,.576),(.034,.576),(.048,.556),(.050,.505),(.040,.462),(.022,.446),(-.022,.446),(-.040,.462),(-.050,.505),(-.048,.556)])
    SZP=lambda P:.0065-np.abs(P[:,0])
    GU=hx('#1d1c21');PL=hx('#4a4951');PLJ=hx('#77757c');PLC=hx('#2b2a30')
    def reg(f): return lambda P:(lambda q:f(q[0],q[1]))(p.uw(P))
    def m_pod(P,N,main):
        u,y,k=p.uw(P);c=np.tile(GU,(len(P),1));e=-pod(u,y);c[(np.abs(e-.0045)<.0008)]=hx('#3d3b43');c[~main]=GU*.7
        for q in(YG,YD): # szlufka, przez którą przechodzi pasek
            yy=q[0];t=(np.abs(u)>.052)&(np.abs(y-yy)<.0125);c[t]=hx('#34323a')
        return c
    def m_cz(P,N,main):
        u,y,k=p.uw(P);c=np.tile(PL,(len(P),1));e=-cz(u,y);c[np.abs(e-.0060)<.0007]=PLC
        for y0 in(.548,.482): c[(np.abs(y-y0-.16*np.abs(u))<.0014)&(e>.006)]=PLC
        r=np.hypot((u-.004*k)/.026,(y-.514+.006*k)/.020)+.55*(szum(u/.016+k*31,y/.007,82)-.5);c[(r<.95)&(e>.007)]=PLJ;c[(r<.45)&(e>.007)]=hx('#96929a')
        s=(k<0)&(np.abs((y-.470)-.55*(u+.006))<.0016)&(np.abs(u+.006)<.024);c[s]=hx('#17161a');s=(k<0)&(np.abs((y-.476)-.55*(u+.002))<.0010)&(np.abs(u+.002)<.016);c[s]=hx('#a9a5ac')
        c[(e<.0012+.0035*np.clip(szum(u/.02+k*7,y/.02,84)-.5,0,1)*2)]=PLJ;c[~main]=PLC;return c
    G0=nd.gaussian_filter(D0,2.2);a=panel(G0,.0075,[reg(pod),SZP],640,'Accessory',m_pod,'ochraniacz, podkładka',.0145,FN=nd.gaussian_filter(D0,3),px=1.2)
    wy=(.0085*np.sqrt(np.clip(-cz(ug.ravel(),Y.ravel())/.026,0,1)).reshape(ug.shape)).astype(np.float32);b=panel(G0-.0095,wy,[reg(cz),SZP],760,'Accessory',m_cz,'ochraniacz, czasza',.0065,FN=nd.gaussian_filter(G0-wy,1.2),px=1.5)
    def wst(P,N,main):
        u,y,k=p.uw(P);c=np.tile(hx('#26252b'),(len(P),1));ph=u/.06;d=np.where(y>KOL,y-ypas(YG,ph),y-ypas(YD,ph));c[np.abs(np.abs(d)-.0062)<.0008]=hx('#45434c')
        t=(ph>1.9)&(ph<2.55);c[t&(np.abs(d)<.0075)]=hx('#39373f');c[np.abs(ph-2.55)<.03]=hx('#0f0e12');c[~main]=hx('#141317');return c
    L=[]
    for nm,q in(('nad',YG),('pod',YD)):
        r=lambda P,q=q:(lambda t:np.maximum(np.abs(t[1]-ypas(q,t[0]/.06))-.0098,.044-np.abs(t[0])))(p.uw(P));L.append(panel(D_,.0030,[r,SZP],620,'Accessory',wst,'pasek '+nm+' kolanem',.0032,FN=nd.gaussian_filter(D_,1.2),px=1.2))
        # klamra-suwak po zewnętrznej stronie
        kb=lambda P,q=q:(lambda t:np.hypot(np.maximum(np.abs(t[0]-.0920)-.0085,0),np.maximum(np.abs(t[1]-ypas(q,t[0]/.06))-.0105,0))-.0030)(p.uw(P))
        def kl(P,N,main,q=q):
            u,y,k=p.uw(P);d=y-ypas(q,u/.06);c=np.tile(hx('#74767e'),(len(P),1));c[(np.abs(np.abs(u-.092)-.0050)<.0022)&(np.abs(d)<.0085)]=hx('#1a191e');c[~main]=hx('#4a4b52');return c
        L.append(panel(D_,.0075,[kb],150,'Accessory',kl,'klamra '+nm+' kolanem',.0060,FN=nd.gaussian_filter(D_,2),px=1.5))
    for x in(a,b): x.W=wagi_kolana(x.P)
    return [a,b]+L
def wagi_kolana(P):
    """Ochraniacz trzyma się podudzia jak prawdziwy: poniżej stawu sztywno z nim, górny brzeg idzie za nogawką uda."""
    W=wagi_po(P);ix=base()['ix'];t=(1-ss(.520,.592,P[:,1]))[:,None];S=np.zeros_like(W)
    for s,n in((-1,'L'),(1,'R')): S[P[:,0]*s>0,ix[f'J_Bip_{n}_LowerLeg']]=1
    return W*(1-t)+S*t
