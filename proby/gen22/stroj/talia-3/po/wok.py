"""Ostatni kurs, wersja dopracowana na głowie „Blisko dziś”. Lewa strona Seki = x<0, przód = z<0."""
from kroj_po import *
POM='#f0641e';PCI='#a83f10';ODB='#eef2f5'
GRAN='#433f66';CIEM='#1f1e33';CZ=hx('#100e18');ZAM=hx('#a8764f');ZAMC=hx('#6a4532');PRZ=hx('#75615f');MET=hx('#a4a9b3');NIC=hx('#cdbfa6');PRG=hx('#53515f')
PODK='#aca69c';SP='#6a5f53';SPC='#423c39';PODS='#5a4a42'
RS=.396;LS=.507;HEM=.934
P0,P1=np.array([-.112,1.262]),np.array([.124,.945]);DL=np.linalg.norm(P1-P0);DT=(P1-P0)/DL;DN=np.array([-DT[1],DT[0]])
zx=lambda y:.020+(1.224-y)*.030 # linia zamka: prawa strona Seki
def slad(col,x,y,m):
    """Ślad pasa bezpieczeństwa: zwęglone brzegi, między nimi zdarta do zamszu skóra z odciskiem splotu. Najmocniej tam, gdzie pas trzyma."""
    s=(x-P0[0])*DT[0]+(y-P0[1])*DT[1];o=(x-P0[0])*DN[0]+(y-P0[1])*DN[1];I=np.interp(s/DL,[-.1,0,.22,.36,.50,.62,.74,.86,1.05],[1,1,1,.60,.55,.42,.85,1,1])
    k=m&(np.abs(o)<.034)&(s>-.03);a=np.abs(o);sg=np.sign(o)
    w=.0205+.0012*(szum(s/.018,sg*9.5,2)-.5);we=k&(a<w)
    st=szum(s/.034,o/.0036,1);ob=szum(s/.040,o/.028,3) # smugi wzdłuż ruchu i większe płaty starcia
    mat=we&(szum(s/.050,o/.016,8)<.45+.55*I)&(s>.004+.010*szum(o/.006,1.5,10));moc=(I+.35*(szum(s/.030,o/.007,5)-.5)>.78);col[mat]=hx('#5c567c');col[mat&moc]=hx('#7b7492') # powłoka starta do matu
    zd=we&(a<w-.0025)&(st*.55+ob*.45<.25*I+.13)&(s>.006+.03*szum(o/.005,3.5,10));col[zd]=ZAM # zdarte do zamszu tylko tam, gdzie pas trzymał
    col[zd&(st*.55+ob*.45<.25*I-.01)]=ZAMC
    br=k&(np.abs(a-w)<.0019*(.35+1.1*szum(s/.020,sg*7.5,4)))&(szum(s/.034,sg*2.5,6)<.06+.80*I)&(s>-.004);col[br]=CZ
    pr=k&(a>w-.001)&(a<w+.0065*np.clip(szum(s/.030,sg*3.5,9)-.40,0,1)*1.6*I);col[pr]=hx('#17131f') # język przypalenia na zewnątrz
    return col
def splaszcz(p,FN):
    """Cienka nakładka dostaje normalne powierzchni pod spodem także na brzegu: gra nie rysuje tam grubej przerywanej kreski."""
    p.N=grad(FN,p.P,.007);return p
def miekka(e,w): return np.clip(e/w,0,1)
def plaszczyzna(p):
    """Przód kurtki świeci jak płaska skóra: normalne na klatce ściągnięte do przodu, żeby światło nie rysowało biustu."""
    x,y,z=p.P.T;k=ss(.985,1.04,y)*(1-ss(1.215,1.250,y))*(1-ss(.085,.118,np.abs(x)))*(z<0)*np.asarray(p.N[:,2]<-.25);n=np.stack([p.N[:,0]*.55,p.N[:,1]*.15,p.N[:,2]],1);N=p.N*(1-k[:,None])+n*k[:,None];p.N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
PACHA=1.200 # m: tu zaczyna się rękaw; niżej jeden szew boczny zamiast dwóch grubych, urwanych odcinków
GLEB=(.0030,.0050) # m: o tyle płytsza kurtka w talii z przodu i z tyłu
def plytko(y): return ss(.980,1.040,y)*(1-ss(1.078,1.150,y))
TALIA=.0100 # m: o tyle na stronę węższa kurtka w pasie 1,04-1,08 m
def wciecie(y): return TALIA*ss(.972,1.036,y)*(1-ss(1.082,1.158,y))
def marszcz(X,Y,Z):
    """Płytkie poprzeczne załamania przy szwach bocznych w talii, inne z lewej i z prawej (metry na zewnątrz)."""
    a=np.abs(X);k=ss(.070,.112,a);o=0
    for y0,h,w,sk in((1.036,.0020,.0060,.10),(1.088,.0016,.0065,-.14)): o=o+(X<0)*h*np.exp(-((Y-y0-sk*(Z+.03))/w)**2)
    for y0,h,w,sk in((1.027,.0015,.0060,-.12),(1.070,.0010,.0055,.08),(1.104,.0017,.0065,.12)): o=o+(X>=0)*h*np.exp(-((Y-y0-sk*(Z+.03))/w)**2)
    return (o*k).astype(np.float32)
def ocena(P,Q,F,FN,cut):
    """(powierzchnia zakładek, powierzchnia odstająca od wzoru) dla wierzchniej warstwy, z dala od brzegów."""
    q=P[Q];c=q.mean(1);u=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);ar=np.linalg.norm(u,axis=1)+1e-12;d=((u/ar[:,None])*grad(FN,c,.007)).sum(1);ve=np.abs(at(F,P))<.0022;zew=ve[Q].all(1)&(np.max([g(c) for g in cut],0)<-.012)
    e=np.max([np.abs(at(F,(q[:,i]+q[:,(i+1)%3])/2)) for i in range(3)]+[np.abs(at(F,c))],0);return round(float((ar*(d<.5)*(d>-.6))[zew].sum()*5e5),1),round(float((ar*np.clip(e-.0016,0,.004)/.001)[zew].sum()*5e5),1)
def skorupa(F,cut,n,th,FN):
    """Jak shell(), ale z kilku uproszczeń siatki bierze to, które najmniej zagina powierzchnię (pojedyncza zakładka dawała kreskę na piersi)."""
    V_,T=iso(F);T=fix(V_,T,F)
    for g in cut: V_,T=clip(V_,T,g)
    V_,T=comps(V_,T);V_,T=rim(V_,T,F,th);best=None
    if os.environ.get('ZRZUT'): np.savez(H+'_t/kur.npz',V=V_,T=T,F=F,FN=FN)
    for agg,m in((5,n),(5,n+16),(5,n+40),(5,n+70),(5,n+100),(4,n),(4,n+40),(4,n+80),(3,n),(3,n+40),(3,n+80)):
        p,f=fast_simplification.simplify(V_.astype(np.float32),T.astype(np.int32),target_count=int(m),agg=agg);P,Q=weld(p.astype(float),f.astype(int));o=ocena(P,Q,F,FN,cut)
        if best is None or sum(o)<sum(best[3]): best=(m,P,Q,o,agg)
    print('siatka kurtki: agg',best[4],'cel',best[0],'zagięcia i odstawanie, mm2',best[3])
    return shade(best[1],best[2],F,FN=FN)
def buduj():
    F,g=pola_po(.012);X,Y,Z=g;C=closed(F,.06)
    cx=lambda y:0*y;tz=curve((.78,.0),(.90,-.006),(1.0,-.020),(1.10,-.024),(1.2,-.010),(1.3,.008))
    # tułów: prosty przód bez podkreślania biustu, bluza lekko wypuszczona nad taśmą dołu
    rx0=curve((.90,.136),(.945,.1345),(.965,.1345),(.990,.1372),(1.05,.1310),(1.12,.1325),(1.19,.1400),(1.245,.138),(1.32,.10));rf0=curve((.90,.104),(.945,.104),(.965,.105),(.99,.113),(1.05,.1165),(1.12,.119),(1.18,.117),(1.25,.090),(1.32,.055));rb0=curve((.90,.094),(.945,.088),(.965,.088),(.99,.092),(1.05,.084),(1.10,.080),(1.2,.080),(1.32,.058));tr=tubeY(X,Y,Z,cx,tz,lambda y:rx0(y)-wciecie(y),lambda y:rf0(y)-GLEB[0]*plytko(y),lambda y:rb0(y)-GLEB[1]*plytko(y),2.6)
    tr=tr-marszcz(X,Y,Z);tr=smax(tr,Y-1.268,.028);z=lambda t:np.abs(((t)%1)*2-1)**1.5
    def fr(x,p):
        a=np.abs(x);inn=.5-.5*np.cos(p);l=.0055*np.exp(-((a-.332)/.034)**2)*z((a+.012*np.cos(p))/.032)*(.15+.85*inn)+.0035*np.exp(-((a-.470)/.020)**2)*z((a+.008*np.sin(p))/.022)
        pr=.0050*np.exp(-((a-.318)/.024)**2)*z((a+.012*np.cos(p))/.030)*(.15+.85*inn)+.0058*ss(.351,.356,a)
        return np.where(x<0,l,pr)
    sl=rekaw(g,curve((.10,.052),(.135,.0540),(.17,.0500),(.21,.0452),(.33,.0400),(.45,.0382),(.480,.0375),(.51,.0355)),x0=.10,fald=fr)
    J=smin(smin(C-.008,tr,.02),sl,.016);JN=nd.gaussian_filter(J,1.7)
    Vp=inpoly([(-.056,1.37),(-.050,1.320),(-.036,1.284),(-.004,1.240),(.012,1.224),(.022,1.224),(.038,1.258),(.048,1.30),(.056,1.37)])
    otw=lambda P:np.maximum(np.where(P[:,1]>1.27,(1-np.hypot(P[:,0]/.0525,(P[:,2]-.010)/.050))*.05,-.05),np.where(P[:,2]<.010,-Vp(P[:,0],P[:,1]),-.05))
    szyja=lambda P:np.where(np.abs(P[:,0])<.100,P[:,1]-(1.319+.20*(P[:,2]-.02)+.50*np.maximum(np.abs(P[:,0])-.055,0)),-.05)
    pt=Gora(GRAN,ax=lambda y:np.where(y<PACHA,.30,.128));pt.bok_w=.0012;f,b=pt.f,pt.b;DK=hx(CIEM);LIN=hx('#776a60')
    bok=curve((.90,.098),(.965,.099),(1.02,.0835),(1.06,.0775),(1.13,.094),(1.20,.108),(1.215,.150)) # granica przodu i boku
    bokt=curve((.90,.092),(.965,.094),(1.02,.0790),(1.06,.0735),(1.13,.090),(1.19,.110),(1.205,.150))
    def tony(c,P,N,sl,fr_):
        x,y,z_=P.T;a=np.abs(x);w=phi_r(P)*RR;c=c.copy();B=np.where(fr_,bok(y),bokt(y))
        c[~sl&(a>B)]=DK;c[sl&(a>.128)&(np.abs(w)>.088)]=DK
        c[sl&(a<.150)&(w<-.062)&(y<1.225)]=DK
        # taśma dołu ze ściągaczem po bokach
        t=y<HEM+.030;c[t]=DK;ka=np.arctan2(x,-(z_+.015));rib=t&(np.abs(np.abs(ka)-1.50)<.52);c[rib&(np.sin(ka*46)>.15)]=hx('#15121f');c[np.abs(y-HEM-.030)<.0011]=CZ
        brz=B-.0012-.0060*szum(y/.0065,np.sign(x)*4.5,17);c=slad(c,x,y,np.where(y<1.165,a<brz,~sl|(a<.135))&fr_) # poniżej pachy ślad kończy się na szwie panelu, postrzępiony na 6 mm; panel i ściągacz czyste
        # przetarcia krawędzi: dół, karczek, granica boku
        n=szum(ka*9,y/.05,11);c[(y<HEM+.0022+.0060*np.clip(n-.50,0,1))&~rib&(z_<-.02)]=PRG # z tyłu brzeg jednolity: jasne przetarcia przy czarnym obrysie wyglądały jak przerywana kreska
        d=np.abs(a-B);k=~sl&~t&(d<.0009);c[k]=CZ;n2=szum(x/.02,y/.030,12);c[~sl&~t&(a<B)&(d>.0009)&(d<.0009+.0038*np.clip(n2-.62,0,1)*2.2)]=PRZ
        return c
    def rekawy(c,P,N,sl,fr_):
        x=P[:,0];a=np.abs(x);w=phi_r(P)*RR;c=c.copy();L=sl&(x<0);R=sl&(x>0);n=szum(a/.018,w/.022,13)
        c[sl&(np.abs(np.abs(w)-.088)<.0009)&(a>.15)]=CZ
        c[L&(np.abs(a-.470)<.0011)]=CZ;c[L&(a>LS-.0025-.010*np.clip(n-.40,0,1))]=PRG
        # wytarty lewy łokieć
        r=np.hypot((a-.330)/.034,(w-.030)/.026);c[L&(r+.55*(szum(a/.030,w/.006,14)-.5)<.62)]=PRZ
        # mankiet prawy: podszewka na wierzchu
        c[R&(a>.3525)]=LIN;c[R&(np.abs(a-.3525)<.0013)]=CZ;c[R&(a>RS-.0028-.007*np.clip(n-.5,0,1))]=hx('#8f7a6a')
        # pas na ramieniu: pomarańcz ze srebrnym odblaskiem
        for q,col in((.0132,POM),(.0027,ODB)):
            k=sl&(np.abs(a-.2020)<q)
            if col==ODB: k&=~(L&(szum(a/.02,w/.018,15)>.70))
            c[k]=hx(col)
        c[sl&(np.abs(np.abs(a-.2020)-.0132)<.0008)]=hx(PCI);kr=L&(np.abs(a-.2020)<.0132)&(w<-.012)&(szum(a/.008,w/.016,16)>.66);c[kr]=hx('#3a1c14')
        return c
    pt.fun+=[tony,rekawy]
    # przód: karczek ze skosem, puste miejsce po plakietce, skośne kieszenie
    for s,xk in((-1,-.012),(1,.034)):
        L=[(s*.150,1.190),(s*.120,1.196),(xk,1.226)];f.c.line(L,.0022,CZ,sm=False);f.c.line([(x,y-.0030) for x,y in L],.0013,hx('#4d4868'),sm=False)
        f.c.line([(s*.060,1.060),(s*.084,.985)],.0070,CZ,sm=False);f.c.line([(s*.060,1.060),(s*.084,.985)],.0024,hx('#5b5678'),sm=False)
    q=[(.049,1.1745),(.101,1.1710),(.0995,1.1490),(.0480,1.1525)];f.c.poly(q,hx('#1e1938'),sm=False);f.c.dash(q+[q[0]],.0016,hx('#6d6684'),.0022,.0034)
    for x,y in(q[0],q[2]): f.c.line([(x-.003,y-.0035),(x+.001,y+.0005),(x+.0045,y+.0045)],.0011,NIC)
    # fałdy tylko tam, gdzie skóra pracuje: pod pachą, nad taśmą dołu
    f.fald([(.126,1.186),(.112,1.166),(.090,1.152)],.010,(1,0));f.fald([(-.126,1.180),(-.114,1.158),(-.094,1.142)],.010,(1,0))
    for x,h,w in((-.078,.040,.010),(-.034,.028,.008),(.062,.036,.010),(.094,.026,.008)): f.fald([(x,.966),(x+.004,.966+h*.5),(x+.012,.966+h)],w,(1,0))
    pass
    # zaszewki w talii: szew zwężany do ostrego końca, nitka obok, krótkie fałdy od talii
    for s,p_ in((-1,[(-.0560,1.062),(-.0545,1.090),(-.0575,1.124)]),(1,[(.0560,1.062),(.0545,1.092),(.0580,1.128)])): f.c.line(p_,.0024,CZ,taper=(1,.35));f.c.dash([(x-s*.0036,y) for x,y in p_[:2]],.0011,hx('#6d6684'),.0036,.0030)
    for s in(-1,1):
        p_=[(s*.0520,.970),(s*.0480,1.030),(s*.0530,1.078)];b.c.line(p_,.0024,CZ,taper=(1,.35));b.c.dash([(x-s*.0036,y) for x,y in p_[:2]],.0011,hx('#6d6684'),.0036,.0030)
    for P_,w_ in(([(-.0790,1.058),(-.0690,1.0655),(-.0600,1.0800)],.0085),([(-.0780,1.050),(-.0700,1.0470),(-.0635,1.0395)],.0060),([(.0790,1.066),(.0700,1.0720),(.0600,1.0700)],.0080),([(.0780,1.052),(.0720,1.0440),(.0690,1.0310)],.0065),([(-.0500,1.075),(-.0420,1.0830),(-.0345,1.0990)],.0060)): f.fald(P_,w_,(1,0))
    for P_,w_ in(([(-.0745,1.060),(-.0640,1.0530),(-.0545,1.0560)],.0085),([(-.0755,1.050),(-.0690,1.0370),(-.0650,1.0200)],.0070),([(.0745,1.064),(.0650,1.0680),(.0555,1.0600)],.0080),([(.0750,1.046),(.0670,1.0400),(.0590,1.0420)],.0065),([(.0470,1.040),(.0360,1.0450),(.0250,1.0420)],.0065),([(-.0470,1.030),(-.0370,1.0270),(-.0290,1.0310)],.0060)): b.fald(P_,w_,(1,0))
    # tył
    b.c.line([(-.150,1.214),(0,1.206),(.150,1.214)],.0018,CZ,sm=False)
    for s in(-1,1):
        b.fald([(s*.100,1.120),(s*.078,1.096),(s*.050+.010,1.090)],.013,(1,0))
        for x,h,w in((.080,.050,.012),(.030,.034,.009)): b.fald([(s*x,.966),(s*x-.004,.966+h*.5),(s*(x-.010),.966+h)],w,(1,0))
    for k in(-1,1):
        r=pt.r[k]
        for x,w,a,e_ in((.302,.013,-.140,-.030),(.332,.015,-.140,-.040),(.352,.011,-.140,-.055)) if k<0 else((.292,.013,-.140,-.030),(.318,.014,-.140,-.040)):
            r.fald([(x,a),(x+.008,(a+e_)/2),(x-.006,e_)],w,(1,0))
        r.fald([(.150,-.125),(.166,-.090),(.172,-.050)],.012,(1,0));r.fald([(.150,.125),(.164,.095),(.168,.060)],.012,(1,0))
        blysk(r,[([(.226,-.026),(.258,-.029),(.288,-.026)],.0085,1)],'#5b5678','#b4b0c8')
    c=pt.r[1].c # łata na prawym łokciu, ręcznie naszyta
    ow=[(-.030,-.040),(.024,-.040),(.030,-.033),(.030,.034),(.023,.040),(-.024,.040),(-.030,.033)];k8=np.radians(8);ow=[(.315+(x*np.cos(k8)-y*np.sin(k8)),.028+(x*np.sin(k8)+y*np.cos(k8))) for x,y in ow];sk_=lambda q:[(.315+(x-.315)*q,.028+(y-.028)*q) for x,y in ow];c.poly(ow,hx(PODS)*.55);c.poly(sk_(.94),hx(PODS))
    q=sk_(.82);c.dash(q+[q[0]],.0016,hx('#8d8172'),.004,.004)
    c=pt.r[-1].c # lewe przedramię: jedno długie cięcie po szkle, grubo zszyte
    a=np.array([.372,-.060]);e=np.array([.456,-.022]);d=e-a;L=np.linalg.norm(d);d/=L;n=np.array([-d[1],d[0]]);c.line([a,(a+e)/2+n*.003,e],.0105,hx('#0d0c14'),taper=(0,0))
    for i,t in enumerate(np.linspace(.008,L-.008,7)): m=a+d*t+n*.0025*np.sin(np.pi*t/L);j=[.0012,-.002,.0008,-.0005,.0022,-.0014,.0004][i];c.line([m-n*.0098-d*(.0015+j),m+n*.0100+d*(.0015-j)],.0036,NIC,sm=False)
    c.line([(.468,-.052),(.507,-.052)],.0060,CZ,sm=False);c.line([(.470,-.052),(.505,-.052)],.0024,MET,sm=False)
    def pasT(col,P,N,sl,fr_): # pas schodzi z pleców na szew barku
        a=np.abs(P[:,0]);t=np.where(sl,P[:,2]>ACz(a)-.002,~fr_);u=np.abs(P[:,1]-(1.250+.08*(np.hypot(np.minimum(a,.125),.03)-.0)));k=t&(a>.080)&(a<.2025);k1=k&(a<.1892);col=col.copy();col[k1&(u<.0132)]=hx(POM);col[k&(u<.0027)&(a<.2025)]=hx(ODB);col[k1&(np.abs(u-.0132)<.0008)]=hx(PCI);return col
    pt.fun+=[pasT];cuts=[lambda P:HEM-P[:,1],konce(LS,RS),szyja,otw]
    kurtka=Part('kurtka','Tops',skorupa(J,cuts,4300,.006,JN),pt)
    # patka od wiatru: osobna warstwa, przetarta na krawędzi
    pl=lambda P:np.abs(P[:,0]-(zx(P[:,1])-.0140))-.0125
    def patka(P,N,main):
        x,y=P[:,0],P[:,1];c=np.tile(hx(GRAN),(len(P),1));e=-pl(P);u=x-zx(y)+.014;c=slad(c,x,y,np.ones(len(P),bool));c[np.abs(e-.0042)<.0007]=CZ
        c[(e<.0008+.0055*np.clip(szum(y/.020,np.sign(u)*3.5,21)-.42,0,1))]=PRZ
        for y0 in(1.205,):
            r=np.hypot(u,y-y0);c[r<.0062]=CZ;c[r<.0046]=MET;c[r<.0018]=hx('#5a5e68')
        c[~main]=CZ;return c
    kl_=panel(J,.0016,[pl,lambda P:P[:,2]-.0,lambda P:.968-P[:,1],lambda P:P[:,1]-1.236,lambda P:.0025-Vp(P[:,0],P[:,1])],360,'Tops',patka,'patka',.0018,FN=JN,px=1.2)
    # odwinięty róg listwy przy dekolcie: pomarańczowa podszewka, jedyny duży znak z przodu
    kq=[(-.0015,1.2350),(-.0180,1.2595),(-.0345,1.2820),(-.0470,1.3080),(-.0520,1.3120),(-.0900,1.2700),(-.0870,1.2600)];kf=inpoly(kq);wol=lambda x,y:np.minimum(((x-.0-0)*0+1),0) if 0 else -np.maximum(inpoly([(.2,1.0),(-.0015,1.2350),(-.0520,1.3120),(.2,1.5)])(x,y),-9)
    def kla_(P,N,main):
        x,y=P[:,0],P[:,1];c=np.tile(hx(POM),(len(P),1));e=-kf(x,y);zg=-wol(x,y);b_=(e<.0042)&(zg>.0046);c[b_]=hx(GRAN);c[(np.abs(e-.0042)<.0007)&(zg>.0046)]=CZ;c[zg<.0022]=hx(PCI);c[(np.abs(e-.0085)<.0007)&(np.sin((x-y)*2*np.pi/.0075)>-.2)]=hx(PCI)
        n=szum(x/.016,y/.016,91);c[(e>.0045)&(np.hypot(x+.082,y-1.269)<.012+.012*n)]=hx('#8a2f10');c[~main]=DK*.8;return c
    kl_f=lambda P:kf(P[:,0],P[:,1]);klapa=panel(J,.0052,[kl_f,lambda P:P[:,2]-.004],260,'Tops',kla_,'odwinięty róg',.0034,FN=JN,px=1.5)
    zb=lambda P:np.abs(P[:,0]-(zx(P[:,1])+.0025))-.0062
    def zam(P,N,main):
        c=np.tile(CZ,(len(P),1));u=P[:,0]-(zx(P[:,1])+.0028);c[(np.abs(u)<.0030)]=MET;c[(np.abs(u)<.0030)&(np.sin(P[:,1]*2*np.pi/.0052)>.25)]=hx('#676b78');return c
    za=panel(J,.0008,[zb,lambda P:P[:,2],lambda P:HEM+.001-P[:,1],lambda P:P[:,1]-1.236,lambda P:.0015-Vp(P[:,0],P[:,1])],200,'Accessory',zam,'zamek',.001,FN=JN,px=1.3)
    # przeszywany bark pod pasek torby (prawa strona)
    ob=lambda P:np.hypot(np.maximum(np.abs(P[:,0]-.133)-.029,0),np.maximum(np.abs(phi_r(P)*RR)-.040,0))-.016
    def bark(P,N,main):
        a=P[:,0];w=phi_r(P)*RR;c=np.tile(DK*1.12,(len(P),1));e=-ob(P);k=np.hypot((w-.0)/.060,(a-.128)/.0165);c[k+.45*(szum(a/.004,w/.045,31)-.5)<.80]=PRZ*.86
        for q in(.110,.128,.146,.164): c[np.abs(a-q)<.0012]=CZ
        c[np.abs(e-.0040)<.0007]=CZ;c[e<.0012+.003*np.clip(szum(a/.02,w/.02,32)-.5,0,1)]=PRZ;c[~main]=CZ;return c
    g_b=lambda a:.0095*ss(.086,.108,a)*(1-.35*ss(.150,.176,a))+.0030*np.sqrt(np.abs(np.sin((a-.110)/.018*np.pi)))*ss(.10,.112,a);ba=panel(J,g_b(np.abs(X)).astype(np.float32),[lambda P:.0-P[:,0],ob,lambda P:1.235-P[:,1]],900,'Tops',bark,'bark pod pasek',.0125,FN=JN,px=1.1)
    # stójka: z tyłu wycięta łukiem pod porty, w środku brązowa podszewka, z tyłu cienka pomarańczowa lamówka
    NK=((np.hypot(X/.048,(Z-.010)/.044)-1)*.046).astype(np.float32);ku=lambda P:np.arctan2(P[:,0],-(P[:,2]-.010));kat=lambda P:np.abs(ku(P))
    gora_=lambda P:np.interp(kat(P),[0,.5,1.1,1.75,2.25,2.65,3.14],[1.318,1.326,1.342,1.346,1.341,1.328,1.322])
    ST=(NK-.0095-.16*(1.340-Y).clip(0,.08)).astype(np.float32);ro=lambda P:np.where(P[:,2]<0,.012+.62*(P[:,1]-1.262).clip(0,1)-np.abs(P[:,0]-.007),-1)
    def sp(P,N,main):
        c=np.tile(DK,(len(P),1));inn=((P[:,0]*N[:,0]+(P[:,2]-.01)*N[:,2])<0);c[inn]=LIN;h=gora_(P)-P[:,1];k=ku(P);e=np.minimum(h,-ro(P));c[~inn&(np.abs(e-.0065)<.0008)]=CZ
        lam=(kat(P)>2.05);c[~inn&~lam&(e<.0012+.0040*np.clip(szum(k*5,P[:,1]/.03,41)-.45,0,1))]=PRZ;c[(h<.0036)&lam]=hx(POM);c[~main&~lam]=PRZ*.8;c[~main&lam&(h<.008)]=hx(POM);c[~main&(h>.008)]=CZ;return c
    sto=Part('stójka','Tops',shell(ST,[lambda P:P[:,1]-gora_(P),lambda P:np.interp(P[:,2],[-.04,-.01,.03],[1.264,1.276,1.300])-P[:,1],ro],760,.0042),sp,px=1.2)
    # podkoszulek
    K=smin(closed(F,.05)-.0035,C-.0035,.004);pk=Gora(PODK,ax=lambda y:.2);pk.szew=False;pk.f.fald([(-.030,1.290),(-.012,1.262),(.010,1.246)],.007)
    gors=Part('podkoszulek','Tops',shell(K,[lambda P:np.maximum(np.abs(P[:,0])-.066,np.where(P[:,2]<0,1.190,1.318)-P[:,1]),lambda P:P[:,1]-(1.311+.25*(P[:,2]-.01)),lambda P:P[:,2]-.010],560,.003),pk)
    top=lambda P:1.314+.20*(P[:,2]-.02);pp=plaski(PODK,.8)
    def szp(P,N,main): c=pp(P,N,main);c[main&(np.abs(top(P)-P[:,1]-.0105)<.0008)]=hx('#6d6862');return c
    szy=Part('podkoszulek','Tops',shell(NK-.0058-.06*(1.345-Y).clip(0,.08),[lambda P:P[:,1]-top(P),lambda P:1.258-P[:,1]],380,.002),szp)
    # pas na plecach z odblaskiem i wypalony znak
    zc=pt.zc;ty=lambda P:zc(P[:,1])-.012-P[:,2];srod=lambda P:1.250+.08*np.hypot(P[:,0],.03);pas=lambda P:np.abs(P[:,1]-srod(P))-.0145
    def ppas(P,N,main):
        u=P[:,1]-srod(P);x=P[:,0];c=np.tile(hx(POM),(len(P),1));c[(np.abs(u)<.0027)]=hx(ODB);c[(np.abs(u)<.0027)&(np.sin(x*2*np.pi/.030)>.985)]=hx('#8d929a');c[np.abs(np.abs(u)-.0112)<.0007]=hx(PCI)
        n=szum(x/.014,u/.012,51);w=(x+.092)/.055;c[(x<-.030)&(n>.42+.55*w)]=hx('#3a1c14');c[(x<-.030)&(n>.60+.55*w)]=CZ;c[~main]=hx(PCI);return c
    pasek=panel(J,.0015,[ty,pas,lambda P:np.abs(P[:,0])-.092],700,'Tops',ppas,'pas na barkach',.0015,FN=JN,px=1.2)
    lg=Gora(GRAN,ax=lambda y:.3);lg.szew=False;c=lg.b.c;Cx,Cy,Rz_=0,1.128,.0660;paczka(c,Cx,Cy,Rz_-.004,CZ,hx('#dccfb8'))
    def znak(P,N,main):
        c=lg(P,N,main);x,y=P[:,0]-Cx,P[:,1]-Cy;d=(x*.64-y*.77)/Rz_;n=.22*(szum(x/.011,y/.011,61)-.5)+.10*(szum(x/.004,y/.004,62)-.5)
        c[d+n>.40]=hx('#8a4f2f');c[d+n>.47]=CZ;c[(d+n>.47)&(szum(x/.006,y/.006,63)>.80)]=hx('#3b2620');return c
    osm=lambda P:np.hypot(P[:,0]-Cx,P[:,1]-Cy)
    logo=panel(J,.0016,[ty,lambda P:osm(P)-Rz_],420,'Accessory',znak,'logo',.0025,FN=JN,px=1.6)
    def osmalenie(c,P,N,sl,fr_): # przypalona skóra wokół znaku
        r=osm(P);t=np.arctan2(P[:,0]-Cx,P[:,1]-Cy);kt=np.abs((t-2.26+np.pi)%(2*np.pi)-np.pi);sila=1-ss(.95,1.45,kt);e=Rz_-.002+sila*(.008+.026*np.clip(szum(t*3.2,r/.05,71)-.15,0,1));c=c.copy();m=~sl&~fr_;c[m&(r<e+.004)&(sila>.05)]=ZAMC;c[m&(r<e)]=CZ;return c
    pt.fun.insert(1,osmalenie)
    import spodnie2;dol,DF,tas=spodnie2.spodnie(base()['F'],J,g);bu,BF=buty_ok(g)
    kryje=[(J,lambda P:(P[:,1]>HEM+.012)&(P[:,0]>-.495)&(P[:,0]<RS-.012)&(P[:,1]<1.285)&~((P[:,2]<0)&(Vp(P[:,0],P[:,1])<.006))),(K,lambda P:(P[:,1]>1.20)&(P[:,1]<1.288)&(np.abs(P[:,0])<.058)&(P[:,2]<.0)),(DF,lambda P:(P[:,1]>.172)&(P[:,1]<.94)),(BF,lambda P:P[:,1]<.175),pod_spodem(.40,1.0),(np.full_like(F,-1.),lambda P:(P[:,1]>1.20)&(P[:,1]<1.297)&(np.abs(P[:,0])<.046)&(P[:,2]<-.012))]
    for p in(kl_,za,logo,pasek): splaszcz(p,JN)
    splaszcz(dol[1],nd.gaussian_filter(DF,1.7)) if 0 else None
    k=np.abs(kurtka.P[:,1]-HEM)<.0030;k&=kurtka.P[:,2]>-.01;kurtka.N[k]=grad(JN,kurtka.P[k],.007) # dolny brzeg z tyłu świeci jak powierzchnia nad nim, więc gra nie rysuje na nim kreski
    for p in(kurtka,kl_,za): plaszczyzna(p)
    return [kurtka,kl_,klapa,ba,gors,szy,sto,przedluz(J,pt)]+dol+bu+[za,pasek,logo]+tas,kryje
KOL=.505
def spodnie(F,C,g):
    X,Y,Z=g;WY=.950;z=lambda t:np.abs((t%1)*2-1)**1.5
    def fl(x,y,p,s): return .0045*np.exp(-((y-.270)/.026)**2)*z((y+.012*np.cos(p-.6*s))/.030)+.004*np.exp(-((y-.505)/.035)**2)*z((y+.010*np.sin(p))/.034)*(.5+.5*np.cos(p))*0
    L=nogawki(g,curve((.14,.0380),(.200,.0385),(.214,.0390),(.228,.0460),(.30,.0490),(.50,.0555),(.62,.063),(.74,.071),(.86,.074)),curve((.14,.0395),(.200,.0400),(.214,.0405),(.228,.048),(.30,.052),(.50,.061),(.62,.068),(.76,.080),(.88,.087)),curve((.14,.041),(.200,.0455),(.214,.0465),(.228,.058),(.32,.063),(.50,.057),(.62,.065),(.76,.079),(.88,.089)),cx=curve((0,.050),(.103,.051),(.22,.056),(.30,.058),(.52,.061),(.70,.073),(.87,.076)),fald=fl)
    D_=smin(smax(C-.0065,.74-Y,.03),L,.020);DN_=nd.gaussian_filter(D_,1.7);p=Dol(SP);CI=hx('#2e2a28');JAS_=hx('#8d8172');CP=hx('#50483f')
    def tony(c,P,N,u,y,k):
        c=c.copy();r=y<.214;c[r]=hx('#2a2728');c[r&(np.sin(u/.06*22)>.2)]=hx('#3d393a');c[np.abs(y-.214)<.0014]=CI
        # wytarte siedzenie i udo wewnątrz: brak; jedna granica karczku z tyłu
        n=szum(u/.02,y/.02,81);c[(y>.2150)&(y<.2185+.006*np.clip(n-.5,0,1))]=JAS_;return c
    p.fun+=[tony]
    for k in(-1,1):
        n=p.n[k];n.los=None
        n.c.line([(-.028,.900),(-.012,.866),(.03,.840),(.075,.834)],.0020,CI)
        n.c.line([(.120,.852),(.155,.838),(.196,.826)],.0020,CI)
        n.c.line([(-.050,.4300),(.010,.405),(.070,.4300)],.0016,CI) if 0 else None
        # pasek przy kostce
        n.c.line([(-.20,.246),(.20,.246)],.0125,CP,sm=False);n.c.line([(.052,.246),(.086,.246)],.0150,hx('#4d4743'),sm=False);n.c.line([(.0605,.2405),(.0605,.2515)],.0022,hx('#8b8d92'),sm=False)
        n.fald([(-.090,.585),(-.066,.570),(-.052,.572)],.009,(1,0))
        n.fald([(.18,.515),(.15,.500),(.110,.506)],.012,(1,0));n.fald([(-.18,.500),(-.15,.486),(-.115,.492)],.012,(1,0));n.fald([(.190,.770),(.155,.748),(.120,.752)],.012,(1,0))
        n.fald([(-.09,.318),(-.05,.300),(.0,.302)],.011,(1,0));n.fald([(.12,.300),(.08,.286),(.04,.288)],.010,(1,0))
    n=p.n[-1] # lewe udo: płaska kieszeń
    n.c.line([(.058,.700),(.128,.700),(.128,.575),(.058,.575),(.058,.700)],.0020,CI,sm=False);n.c.line([(.058,.672),(.093,.662),(.128,.672)],.0020,CI,sm=False)
    dol=[Part('spodnie','Bottoms',shell(D_,[lambda P:P[:,1]-WY,lambda P:.150-P[:,1]],2900,.005,FN=DN_),p)]
    # kolana: wypukły panel z ciemnego płótna, szersze u góry
    kp=inpoly([(-.052,.572),(.056,.572),(.066,.545),(.058,.455),(.036,.424),(-.028,.424),(-.050,.455),(-.060,.545)])
    def kolr(P): u,y,k=p.uw(P);return kp(u,y)
    def kp_(P,N,main):
        u,y,k=p.uw(P);c=np.tile(CP,(len(P),1));e=-kp(u,y);c[np.abs(e-.0055)<.0008]=hx('#24201f')
        for y0 in(.538,.470): c[(np.abs(y-y0+.10*np.abs(u))<.0011)&(e>.006)]=hx('#24201f')
        w_=np.where(k>0,1.25,1.);r=np.hypot((u-.004*k)/(.030*w_),(y-.503+.006*k)/(.020*w_))+.10*(szum(u/.020+k*31,y/.014,82)-.5);c[(r<1.)&(e>.007)]=hx('#5f5549');c[~main]=hx('#211e1d')
        lk=(k<0)&(np.abs((y-.452)-.35*(u+.004))<.0030)&(np.abs(u+.004)<.026);c[lk]=hx('#131112');st=(k<0)&(np.abs((y-.452)-.35*(u+.004))<.0085)&(np.abs(u+.004)<.022)&(np.abs(((u+.004)/.0088)%1-.5)<.17);c[st]=NIC*.9;return c
    kol=panel(D_,.0012,[kolr],760,'Bottoms',kp_,'kolana',.0014,FN=DN_,px=1.15)
    # prawe udo: otwarta kieszeń na skaner (pusta) z paskiem
    kk=inpoly([(.050,.706),(.104,.686),(.110,.575),(.101,.560),(.055,.560),(.047,.575)])
    def ks(P): u,y,k=p.uw(P);return np.where(k>0,kk(u,y),.05)
    def ksp(P,N,main):
        u,y,k=p.uw(P);c=np.tile(CP*1.05,(len(P),1));e=-kk(u,y);g_=.706-.37*(u-.050)-y;c[g_<.0205]=hx('#121113');c[np.abs(g_-.0205)<.0016]=JAS_;c[(np.abs(e-.0048)<.0008)&(g_>.021)]=hx('#24201f')
        t=np.abs(u-.078)<.0085;c[t&(y>.622)]=hx('#4d4743');c[(np.abs(np.abs(u-.078)-.0085)<.0008)&(y>.622)]=hx('#24201f');r=np.hypot(u-.078,y-.631);c[r<.0046]=hx('#8b8d92');c[~main]=hx('#211e1d');return c
    kie=panel(D_,.0105,[ks],420,'Bottoms',ksp,'kieszeń na skaner',.011,FN=DN_,px=1.3)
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
    return dol+[kol,kie],D_,[ta,kla,kon]
def buty_ok(g):
    """Terenowe buty za kostkę: jasna gruba podeszwa, gumowy nosek, usztywniony bok, krótkie sznurowanie."""
    H=.176;sza=nogawki(g,curve((.05,.036),(.10,.038),(.15,.0415),(.18,.0430),(.22,.043)),curve((.05,.040),(.10,.041),(.15,.0435),(.18,.0445),(.22,.045)),curve((.05,.040),(.10,.036),(.15,.0450),(.18,.0485),(.22,.049)),top=.25)
    B=buty_po(g,.24,.030,.007,szaft=sza);K=hx('#3a3332');K2=hx('#574c47');PO_=hx('#a2988a');GU=hx('#211e20');SN=hx('#c9bca6')
    def paint(P,N,main):
        c=np.tile(K,(len(P),1));x,y,z=np.abs(P[:,0])-LCx(P[:,1]),P[:,1],P[:,2];s=y<.0305;c[s]=PO_;c[s&(y<.0105)]=GU;c[(y>.0285)&(y<.0322)]=GU;fi=np.arctan2(x,-(z-LCz(y)))
        c[(z<-.092)&(y>.0322)]=GU;c[(np.abs(z+.092)<.0013)&(y>.0322)]=hx('#0f0e10')
        b=(np.abs(x)>.016)&(y>.0322)&(y<.040+.62*(z+.075).clip(0,.13))&(z>-.080);c[b]=K2;c[(np.abs(y-(.040+.62*(z+.075).clip(0,.13)))<.0013)&(np.abs(x)>.016)&(z>-.080)&(z<.05)]=hx('#1a1718')
        jez=((y>.085)&(y<H-.010)&(np.abs(fi)<.44)&(z<LCz(y)))|((z>-.085)&(z<-.02)&(np.abs(x)<.016)&(y>.045)&(y<.10));c[jez]=hx('#262123')
        for y0 in(.108,.127,.146): c[jez&((np.abs(y-y0-.020*fi)<.0019)|(np.abs(y-y0+.020*fi)<.0019))]=SN
        for z0 in(-.038,-.055,-.072): c[jez&(y<=.10)&((np.abs(z-z0-.42*x)<.0019)|(np.abs(z-z0+.42*x)<.0019))]=SN
        c[(z>.040)&(np.abs(x)<.010)&(y>.120)&(y<H-.004)]=hx(POM)*.86;c[(y>H-.0100)]=hx('#6a5c54');c[np.abs(y-H+.0105)<.0010]=hx('#1a1718')
        c[~main&~s]*=.6;return c
    return [Part('buty','Shoes',shell(B,[lambda P:P[:,1]-H],2500,.005),paint)],B
