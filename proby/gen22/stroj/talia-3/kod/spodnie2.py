"""Spodnie robocze szyte na figurę i osobne ochraniacze kolan. Bryła liczona z ciała (nie z rur), krok przy ciele, kolana i podudzia luźniejsze."""
from kroj_po import *
POM='#f0641e';PCI='#a83f10';SP='#6a5f53';NIC=hx('#cdbfa6')
KROK=.807          # wysokość kroku spodni (ciało: 0,820)
STAN=.984          # górny brzeg pod kurtką
PLASK=(.7,.18) # podbrzusze: krzywizna normalnych w poprzek i wychylenie w górę
WEW=-.42 # pochylenie normalnych w dół na wewnętrznej stronie uda
KOL=.518           # staw kolana
YG=(.578,.652);YD=(.446,.428) # pasek nad i pod zgięciem: wysokość z boku i z tyłu
FAL=np.array([.80,.745,.70]);FAL2=np.array([.60,.545,.51]) # fałdy na spodniach: ciepły brąz zamiast granatu, drugi ton węższy i ciemniejszy
CI=hx('#2e2a28');JAS_=hx('#8d8172');CP=hx('#50483f')
def segd(x,y,pts):
    d=np.full(np.shape(x),1e9)
    for (a,b),(c,e) in zip(pts[:-1],pts[1:]): t=np.clip(((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2+1e-12),0,1);d=np.minimum(d,np.hypot(x-a-t*(c-a),y-b-t*(e-b)))
    return d
def ypas(q,phi): t=ss(1.0,2.6,np.abs(phi));return q[0]+(q[1]-q[0])*t
z_=lambda t:np.abs((t%1)*2-1)**1.5
def sciag(Y,ph,s):
    """Pasek ściąga nogawkę (metry, dodatnie = w głąb): wcisk pod paskiem, nad nim wyższy wałek, pod nim niższy, nierówno dookoła i inaczej na każdej nodze."""
    o=0;ty=ss(.95,1.35,np.abs(ph))
    for j,q in enumerate((YG,YD)):
        d=Y-ypas(q,ph);f=1.7*j+.9*s;nu=.55+.45*np.sin(3*ph+f)*np.cos(1.5*ph-1.1*f);nd_=.55+.45*np.sin(2.5*ph-f+1.3)
        o=o+(.0095*np.exp(-(d/.0125)**2)-(.0088-.0022*j)*np.exp(-((d-.0255)/.0115)**2)*nu-.0056*np.exp(-((d+.0245)/.0100)**2)*nd_)*ty
    return o
def noga_pol(F,g,scisk=True):
    X,Y,Z=g;up=F[:,:,:]
    o=None;luz=curve((.40,.010),(.52,.0085),(.60,.0075),(.70,.0065),(.80,.0060),(.90,.0060))
    P1=closed(np.maximum(F,-X),.034,1.1);P2=P1[::-1] if np.abs(F-F[::-1]).max()<.02 else closed(np.maximum(F,X),.034,1.1)
    r=[]
    for s,C in((1,P1),(-1,P2)):
        dx=s*X-LCx(Y);dz=Z-LCz(Y);ph=np.arctan2(dx,-dz);ty=ss(1.0,1.9,np.abs(ph));f=luz(Y)
        # fałdy: pod pośladkiem, w pachwinie, nad i pod kolanem z tyłu
        f=f+.0034*np.exp(-((Y-.782+.10*(np.abs(X)-.07))/.0085)**2)*ss(1.7,2.3,np.abs(ph))*np.exp(-((np.abs(X)-.070)/.034)**2)
        f=f+.0120*np.exp(-((Y-.535)/np.where(Y<.535,.045,.055))**2)*ss(1.9,2.6,np.abs(ph)) # w dole podkolanowym materiał wisi od uda do łydki, nie wchodzi za nogą
        f=f+.0030*z_((Y+.012*np.cos(ph+.6*s))/.026)*np.exp(-((Y-.520)/.030)**2)*ty
        C=C-f
        if scisk:
            C=C+sciag(Y,ph,s)
        r.append(np.where(s*X>=0,C,.2))
    return np.minimum(r[0],r[1]).astype(np.float32)
def rura(g,scisk=True):
    """Podudzie: od kolana luźniej do ściągacza."""
    def fl(x,y,p,s):
        o=.0040*np.exp(-((y-.250)/.020)**2)*z_((y+.012*np.cos(p-.6*s))/.030)
        if scisk:
            o=o-sciag(y,p,s)
        return o
    return nogawki(g,curve((.14,.0380),(.200,.0385),(.214,.0390),(.223,.0455),(.238,.0470),(.262,.0452),(.30,.0470),(.38,.0495),(.50,.0490),(.56,.047)),curve((.14,.0395),(.200,.0400),(.214,.0405),(.223,.0470),(.238,.0490),(.262,.0470),(.30,.0485),(.38,.0510),(.50,.056),(.56,.055)),curve((.14,.041),(.200,.0455),(.214,.0465),(.223,.0560),(.238,.0590),(.262,.0570),(.30,.0590),(.38,.0615),(.50,.0600),(.56,.058)),cx=curve((0,.050),(.103,.051),(.22,.056),(.30,.058),(.52,.060)),top=.53,fald=fl)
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
    X,Y,Z=g;D0=pole(F,g,False);D_=pole(F,g,True);pod=np.where(Y>.885,J+.0048-.55*np.maximum(.936-Y,0),-1.);D_=smax(D_+(.0032*ss(.884,.902,Y)).astype(np.float32),pod.astype(np.float32),.004);DN_=nd.gaussian_filter(D_,1.5);p=Dol(SP)
    fr=Plotna((-.20,.20,.70,1.00),2600)
    fr.fald([(-.022,.833),(-.040,.841),(-.062,.853)],.0062,(0,0));fr.fald([(-.026,.8205),(-.043,.826),(-.058,.833)],.0046,(0,0));fr.fald([(.021,.827),(.036,.8335),(.049,.842)],.0055,(0,0))
    for q_,w_ in((.0350,.0011),(.0292,.0011)): fr.c.dash([(q_,.900),(q_,.862),(q_-.004,.850),(q_-.014,.8415),(q_-.028,.8375)] if q_>.03 else [(q_,.900),(q_,.863),(q_-.004,.8535),(q_-.013,.8465),(q_-.0245,.8435)],w_,hx('#93866f'),.0045,.0022)
    fr.c.line([(.0012,.900),(.0012,.836)],.0018,CI,sm=False)
    def tony(c,P,N,u,y,k):
        x,z=P[:,0],P[:,2];a=np.abs(x);c=c.copy();r=y<.214;c[r]=hx('#2a2728');c[r&(np.sin(u/.06*22)>.2)]=hx('#3d393a');c[np.abs(y-.214)<.0014]=CI
        n=szum(u/.02,y/.02,81);c[(y>.2150)&(y<.2185+.006*np.clip(n-.5,0,1))]=JAS_
        c=na_(fr,c,x,y,(z<-.02)&(y>.78))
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
        n=p.n[k];n.los=None;n.na=(lambda n:lambda col,u,w,m=None:na_(n,col,u,w,m))(n)
        n.c.line([(-.028,.900),(-.012,.868),(.03,.846),(.078,.840)],.0020,CI) # kieszeń z przodu
        n.c.line([(-.20,.246),(.20,.246)],.0125,CP,sm=False);n.c.line([(.052,.246),(.086,.246)],.0150,hx('#4d4743'),sm=False);n.c.line([(.0605,.2405),(.0605,.2515)],.0022,hx('#8b8d92'),sm=False)
        # pod pośladkiem: łuk i druga, krótsza
        n.fald([(-.158,.776),(.172,.764),(.135,.774)][1:] ,.0070,(0,0));n.fald([(-.186,.766),(-.165,.770),(-.142,.784)],.0080,(0,1));n.fald([(.187,.744),(.165,.742),(.146,.748)],.0060,(0,0))
        # pod kolanem i przy paskach
        n.fald([(.184,.530),(.155,.520),(.125,.526)],.009,(0,0));n.fald([(-.184,.512),(-.150,.504),(-.120,.510)],.009,(0,0))
        # fałdy od pasków: zbiegają się przy klamrze (zewnątrz) i po wewnętrznej stronie, różnej długości, inne na każdej nodze
        for q,gora,F_ in faldy(k):
            for u0,du,L,w in F_:
                yy=lambda u:float(ypas(q,np.array(u/.06)));zn=1 if gora else -1;y0=yy(u0)+zn*.0085;P_=[(u0,y0),(u0+du*.45,y0+zn*L*.52),(u0+du,y0+zn*L)]
                n.fald(P_,w,(.55,0));
                if w>.0065: n.fald([(a_,b_) for a_,b_ in P_],w*.36,(.6,0),k=2)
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
    kie=panel(D_,.0100,[ks],420,'Bottoms',ksp,'kieszeń na skaner',.0165,FN=DN_,px=1.3)
    # pas i klamra bez zmian
    Yb=.9145;TA=hx('#1b1b21');R=np.random.default_rng(12);zab=R.uniform(-.0045,.0045,20)
    dolp=lambda P:.8950-.0110*np.exp(-(P[:,0]/.085)**2)*ss(-.01,.05,P[:,2])
    def tp(P,N,main):
        c=np.tile(TA,(len(P),1));y=P[:,1];d=y-dolp(P)
        for e in(np.abs(d-.0070),np.abs(y-.9270)): c[e<.0014]=hx('#44464f')
        c[y>.9305]=hx('#1f1f25');return c
    ta=Part('pas','Accessory',shell(D_-(.0034-.0016*ss(.925,.936,Y)).astype(np.float32),[lambda P:dolp(P)-P[:,1],lambda P:P[:,1]-.9385],1100,.0080,FN=DN_),tp);ta.N=grad(DN_,ta.P,.007)
    kx=-.052;box=lambda P,x,y,a,b_,r:np.hypot(np.maximum(np.abs(P[:,0]-x)-a+r,0),np.maximum(np.abs(P[:,1]-y)-b_+r,0))-r
    def kl(P,N,main):
        c=np.tile(hx(POM),(len(P),1));x,y=P[:,0]-kx,P[:,1]-Yb;e=box(P,kx,Yb,.0215,.0240,.006);c[e>-.0024]=hx(PCI);c[(np.abs(x+.0115)<.0022)&(np.abs(y)<.0150)]=hx('#1a1a1e');c[np.abs(np.maximum(np.abs(x-.0040)-.0085,np.abs(y)-.0120))<.0011]=hx('#7a2a0a');c[~main]*=.62;return c
    kla=Part('klamra','Accessory',shell(D_-.0085,[lambda P:box(P,kx,Yb,.0215,.0240,.006),lambda P:P[:,2]],260,.007),kl,px=1.6)
    tx=-.082;dn=lambda P:.832+np.interp(P[:,0],np.linspace(tx-.02,tx+.02,20),zab)*1.3
    def og(P,N,main): c=np.tile(TA,(len(P),1));u=P[:,0]-tx;c[:]=TA;c[np.abs(np.abs(u)-.0125)<.0016]=hx('#4a4c57');f_=(P[:,1]-dn(P));c[(f_<.016)&(np.sin(P[:,0]*2600)>-.1)]=hx('#8f8f98');c[~main]*=.7;return c
    kon=Part('koniec pasa','Accessory',shell(D_-.0048,[lambda P:np.abs(P[:,0]-tx)-.0185,lambda P:dn(P)-P[:,1],lambda P:P[:,1]-(Yb+.014),lambda P:P[:,2]],240,.0025),og,px=1.3)
    return dol+[kie],D_,[ta,kla,kon]+ochraniacze(D_,D0,DN_,p,g)
def na_(pl,col,u,w,m=None):
    """Płótno spodni z ciepłymi tonami fałd."""
    col=pl.c.over(col,u,w,m);z=np.zeros((len(col),3))
    for cv,t in((pl.s,FAL),(pl.t,FAL2)): a=1-cv.over(np.ones_like(z),u,w,m)[:,:1];col=col*(1-a+a*t)
    return col
def faldy(k):
    """(pasek, nad nim?, [(kąt*0,06 na pasku, przesunięcie końca, długość, szerokość)]). Klamra: 0,092; tył nogi: +-0,188; wewnątrz: -0,094."""
    if k>0: return [(YG,True,[(.112,.010,.030,.0055),(.124,.030,.052,.0090),(.137,.052,.066,.0085),(-.120,-.026,.050,.0085)]),(YG,False,[(.116,.018,.030,.0085),(-.128,-.022,.040,.0070),(-.112,-.004,.022,.0050)]),
                     (YD,True,[(.110,.014,.034,.0080),(.121,.040,.058,.0090),(-.122,-.034,.050,.0085)]),(YD,False,[(.114,.022,.044,.0085),(.126,.040,.028,.0055),(-.120,-.020,.056,.0080)])]
    return [(YG,True,[(.114,.022,.060,.0090),(.128,.046,.044,.0070),(-.116,-.012,.034,.0060),(-.130,-.040,.068,.0090)]),(YG,False,[(.110,.008,.024,.0055),(.124,.034,.040,.0085),(-.122,-.030,.032,.0070)]),
            (YD,True,[(.116,.028,.042,.0085),(-.114,-.012,.028,.0055),(-.126,-.036,.060,.0090)]),(YD,False,[(.112,.010,.030,.0060),(.122,.036,.060,.0090),(-.118,-.026,.036,.0080)])]
def normalne_nog(p,D_,DN_,g):
    """Normalne poniżej kroku liczone osobno dla każdej nogi: wspólne pole uśrednia obie nogi i wewnętrzna strona uda dostawała normalne bokiem do kamery (szare plamy)."""
    X,Y,Z=g;x,y,z=p.P.T;N=grad(DN_,p.P,.007);t=ss(KROK-.030,KROK+.012,y)[:,None]
    for s in(-1,1):
        k=np.nonzero((np.sign(x)==s)&(y<KROK+.012))[0];FL=nd.gaussian_filter(np.maximum(D_,-s*X).astype(np.float32),1.4);n=grad(FL,p.P[k],.006);N[k]=N[k]*t[k]+n*(1-t[k])
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;ax=np.abs(x)
    # podbrzusze jako jedna łagodna płaszczyzna lekko zwrócona w górę: granica cienia idzie skosem przez biodro i udo, zamiast obrysowywać krocze
    w=(ss(.735,.850,y)*(1-ss(.930,.950,y))*(1-ss(.085,.140,ax))*ss(.030,.055,-z))[:,None];M=np.stack([x*PLASK[0],np.full_like(x,PLASK[1]),np.full_like(x,-1.)],1);M/=np.linalg.norm(M,axis=1,keepdims=True);N=N*(1-w)+M*w
    # wewnętrzna strona ud zwrócona lekko w dół: łatka obrysu nie daje światła spodom, więc od kroku do kolana nie ma jasnej linii, a cień jest tam głębszy
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;q=ss(.10,.45,-np.sign(x)*N[:,0])*ss(.52,.60,y)*(1-ss(.735,.832,y))*(1-ss(.075,.095,ax));N[:,1]=N[:,1]*(1-q)+WEW*q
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
        u,y,k=p.uw(P);c=np.tile(hx('#26252b'),(len(P),1));ph=u/.06;d=np.where(y>KOL,y-ypas(YG,ph),y-ypas(YD,ph));c[np.abs(np.abs(d)-.0058)<.0009]=hx('#3b3941')
        t=(ph>1.9)&(ph<2.55);c[t&(np.abs(d)<.0075)]=hx('#39373f');c[np.abs(ph-2.55)<.03]=hx('#0f0e12');c[~main]=hx('#141317');return c
    L=[]
    for nm,q in(('nad',YG),('pod',YD)):
        r=lambda P,q=q:(lambda t:np.maximum(np.abs(t[1]-ypas(q,t[0]/.06))-.0098,.044-np.abs(t[0])))(p.uw(P));L.append(panel(D_,.0030,[r,SZP],620,'Accessory',wst,'pasek '+nm+' kolanem',.0075,FN=nd.gaussian_filter(D_,1.2),px=1.2));L[-1].N=grad(nd.gaussian_filter(D_,1.6),L[-1].P,.007)
        # klamra-suwak po zewnętrznej stronie
        kb=lambda P,q=q:(lambda t:np.hypot(np.maximum(np.abs(t[0]-.0920)-.0110,0),np.maximum(np.abs(t[1]-ypas(q,t[0]/.06))-.0080,0))-.0030)(p.uw(P))
        def kl(P,N,main,q=q):
            u,y,k=p.uw(P);d=y-ypas(q,u/.06);c=np.tile(hx('#6d6a70'),(len(P),1));c[(np.abs(np.abs(u-.092)-.0060)<.0040)&(np.abs(d)<.0065)]=hx('#1d1c21');c[~main]=hx('#45434a');return c
        L.append(panel(D_,.0075,[kb],150,'Accessory',kl,'klamra '+nm+' kolanem',.0060,FN=nd.gaussian_filter(D_,2),px=1.5))
    for x in(a,b): x.W=wagi_kolana(x.P)
    return [a,b]+L
def wagi_kolana(P):
    """Ochraniacz trzyma się podudzia jak prawdziwy: poniżej stawu sztywno z nim, górny brzeg idzie za nogawką uda."""
    W=wagi_po(P);ix=base()['ix'];t=(1-ss(.520,.592,P[:,1]))[:,None];S=np.zeros_like(W)
    for s,n in((-1,'L'),(1,'R')): S[P[:,0]*s>0,ix[f'J_Bip_{n}_LowerLeg']]=1
    return W*(1-t)+S*t
