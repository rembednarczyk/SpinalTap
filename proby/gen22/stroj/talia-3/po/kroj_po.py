"""Poprawki po ocenie sędziów, wspólne dla A_po, B_po, C_po. Stare pliki (kroj.py, wA.py...) zostają bez zmian."""
from kroj import *
import kroj as _k
MIX=.046 # m: w pasie tej szerokości od osi wagi lewej i prawej nogi przechodzą w siebie (krok w wykroku)
XS=(-1,1) # -1 = lewa ręka Seki, 1 = prawa
def pola_po(d=.012):
    """Pole ciała z biodrami węższymi o d na stronę. Skóra pod spodniami i tak jest usuwana, więc nic nie przebija."""
    F,g=base()['F0'],grid();X,Y,Z=g;w=ss(.60,.78,Y)*(1-ss(.905,.985,Y))*ss(.05,.12,np.abs(X));return (F+d*w).astype(np.float32),g
def pod_spodem(y0,y1):
    """Obszar skóry zakrytej zawsze (niezależnie od pola): po zwężeniu bioder dawna skóra leży na zewnątrz materiału."""
    F=base()['F'];return (np.full_like(F,-1.),lambda P:(P[:,1]>y0)&(P[:,1]<y1)&(np.abs(P[:,0])<.20))
_w={}
def scal(W):
    W=W.copy();c=base()['ix']
    for s in 'LR': W[:,c[f'J_Bip_{s}_UpperLeg']]+=W[:,c[f'J_Sec_{s}_UpperLeg']];W[:,c[f'J_Sec_{s}_UpperLeg']]=0
    return W
def wagi_po(P):
    """Wagi gładkie w pasie i udach (średnia z ok. 2,5 cm, bez mieszania nóg poniżej kroku), żeby pachwina nie łamała się w klin."""
    W=weights(P) # pomocnicza kość uda stoi sztywno na udzie: razem jest najwyżej pięć wpływów, a plik mieści cztery
    W=scal(W);k=np.nonzero((P[:,1]>.36)&(P[:,1]<1.06)&(np.abs(P[:,0])<.24))[0]
    if not len(k): return W
    if not _w:
        c=base();t,b=c['tb'];r=np.random.default_rng(5);i=np.nonzero((c['S'][:,1]>.28)&(c['S'][:,1]<1.14)&(np.abs(c['S'][:,0])<.20))[0];i=r.choice(i,24000,False);_w['S']=c['S'][i];_w['W']=(c['W'][c['T'][t[i]]]*b[i][...,None]).sum(1).astype(np.float32);_w['W']=scal(_w['W']);_w['kd']=cKDTree(_w['S'])
    Q=P[k];d,j=_w['kd'].query(Q,k=520,workers=2);sg=(.026+.014*ss(.74,.79,Q[:,1])*(1-ss(.87,.93,Q[:,1]))*(1-ss(.05,.11,np.abs(Q[:,0]))))[:,None];w=np.exp(-(d**2-d[:,:1]**2)/(2*sg*sg));x=_w['S'][j][...,0];same=np.sign(x)==np.sign(Q[:,:1]);mix=np.maximum(ss(.76,.90,Q[:,1]),(1-ss(.0,MIX,np.abs(Q[:,0])))*ss(.752,.800,Q[:,1]))[:,None];w=w*np.where(same,1,mix);w/=w.sum(1,keepdims=True)+1e-12
    N=np.zeros((len(k),W.shape[1]),np.float32)
    for s in range(0,len(k),2000): N[s:s+2000]=(w[s:s+2000,:,None]*_w['W'][j[s:s+2000]]).sum(1)
    a=(ss(.36,.46,Q[:,1])*(1-ss(1.0,1.06,Q[:,1])))[:,None];W[k]=W[k]*(1-a)+N*a;return W
def krok(p):
    """Normalne w kroku po skosie i osobne dla lewej i prawej nogi. Obrys światłem w grze rusza, gdy powierzchnia stoi bokiem do kamery (1-|n·v| > 0,66),
    a wspólne normalne na osi ciała stały bokiem w każdym ujęciu z profilu i dawały białe plamy."""
    c=p.P[p.T][:,:,0].mean(1);y3=p.P[p.T][:,:,1].mean(1);t=(np.abs(c)<.09)&(y3>.58)&(y3<.95);R=t&(c>0);o=len(p.P);u=np.unique(p.T[R]);m=np.arange(o);m[u]=o+np.arange(len(u));Tn=p.T.copy();Tn[R]=m[p.T[R]]
    st=np.where(p.P[:,0]<0,-1,1);st=np.r_[st,np.ones(len(u))];L=np.unique(Tn[t&~R]);st[L]=-1;p.P=np.r_[p.P,p.P[u]];p.N=np.r_[p.N,p.N[u]];p.W=np.r_[p.W,p.W[u]];p.T=Tn
    x,y,z=p.P.T;N=p.N;ax=np.abs(x);inn=np.where(st*N[:,0]<0,np.abs(N[:,0]),0)
    k1=ss(.58,.66,y)*(1-ss(.90,.94,y))*(1-ss(.055,.092,ax))*np.clip((np.hypot(inn,np.maximum(-N[:,1],0))-.42)*4,0,1);k2=ss(.60,.68,y)*(1-ss(.80,.86,y))*(1-ss(.030,.058,ax))*(z>.0);k=np.maximum(k1,k2);V_=__import__('os').environ.get('KROK','p')
    if V_=='a': return p
    if V_=='c': k=k*.5
    if V_=='d': k=k2
    if V_ in 'fghi': k=np.maximum(k2,ss(.62,.70,y)*(1-ss(.84,.92,y))*(1-ss(.040,.085,ax))*(z<=0)*(.8 if V_=='f' else 1))
    if V_ in 'jkl':
        # wewnętrzna strona uda: normalna zawsze wychylona do środka co najmniej o m, żeby z profilu nie stała bokiem do kamery
        m={'j':.5,'k':.62,'l':.62}[V_];q=ss(.40,.50,y)*(1-ss(.795,.825,y))*(1-ss(*((.085,.115) if V_!='l' else (.105,.14)),ax));iw=-st*N[:,0];nw=np.maximum(iw,m);r=np.sqrt((1-nw**2)/np.maximum(N[:,1]**2+N[:,2]**2,1e-6));Q=np.stack([-st*nw,N[:,1]*r,N[:,2]*r],1);N=N*(1-q[:,None])+Q*q[:,None];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;k=k2*(1-q)
    if V_ in 'mn':
        # tył wewnętrznej strony uda: normalna wychylona do środka co najmniej o m, żeby w chodzie z profilu nie stała bokiem do kamery (biała plama pod pośladkiem)
        m={'m':.40,'n':.48}[V_];q=ss(.58,.68,y)*(1-ss(.80,.86,y))*(1-ss(.07,.11,ax))*ss(.0,.02,-z)*ss(.15,.45,-N[:,2]);iw=-st*N[:,0];nw=np.maximum(iw,m);r=np.sqrt((1-nw**2)/np.maximum(N[:,1]**2+N[:,2]**2,1e-6));Q=np.stack([-st*nw,N[:,1]*r,N[:,2]*r],1);N=N*(1-q[:,None])+Q*q[:,None];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;k=k2
    if V_=='p': k=k2*(1-ss(.0,.05,.80-y)) # tylko szew z przodu nad krokiem, uda zostają ze zwykłymi normalnymi
    if V_=='e':
        M=N.copy();M[:,1]+=.0;T=np.stack([0*x,-.35+0*x,np.where(z<.0,-1.,1.)],1);T/=np.linalg.norm(T,axis=1,keepdims=True);M=N*(1-.45*k1[:,None])+T*.45*k1[:,None];p.N=M/(np.linalg.norm(M,axis=1,keepdims=True)+1e-9);return p
    zs=np.where(np.abs(N[:,2])>.35,np.sign(N[:,2]),np.where(z<0,-1.,1.));sx_=.25 if V_=='f' else .55 if V_=='g' else .46 if V_=='h' else np.where(z>0,.43,.50) if V_=='i' else .43;T=np.stack([-st*sx_,0*x,zs*np.sqrt(1-sx_**2)],1);M=N*(1-k[:,None])+T*k[:,None];p.N=M/(np.linalg.norm(M,axis=1,keepdims=True)+1e-9);return p
def pacha(P,W,r=.026,m=28):
    """Wagi pod pachą uśrednione w kuli 2,6 cm: rękaw przechodzi w bok kurtki łagodnie, zamiast rozciągać kilka krótkich krawędzi."""
    ax=np.abs(P[:,0]);a=ss(.095,.115,ax)*(1-ss(.175,.215,ax))*ss(1.10,1.13,P[:,1])*(1-ss(1.215,1.250,P[:,1]));k=np.nonzero(a>0)[0]
    if not len(k): return W
    D=np.random.default_rng(9).normal(size=(m,3));D/=np.linalg.norm(D,axis=1,keepdims=True);D*=r*np.cbrt(np.linspace(.05,1,m))[:,None];o=sum(weights(P[k]+d) for d in D)/m;W=W.copy();W[k]=W[k]*(1-a[k,None])+o*a[k,None];return W
def dokoncz(parts):
    for p in parts:
        if p.W is None: p.W=wagi_po(p.P)
        if p.W is not None and p.mat=='Tops' and 'przedłużka' not in p.name: p.W=pacha(p.P,pacha(p.P,p.W),.034,48) # drugi raz szerzej (3,4 cm): z rękami w górze rozciągnięcie 3,08 -> 2,3
        if p.name in('spodnie-stare',): krok(p)
    return parts
def buty_po(g,H,podeszwa=.022,luz=.007,szaft=None,czub=.004,sz=.004):
    """Jak buty(), ale cholewka kończy się nad podeszwą: spód zamknięty i równo na 0,000 m."""
    if szaft is not None: szaft=smax(szaft,.030-g[1],.004).astype(np.float32)
    r=buty(g,H,podeszwa,luz,szaft,czub,sz);return smax(r,-g[1]-.0,.0005).astype(np.float32)
def przedluz(K,paint,x1=.175,x0=XE+.026,inn=.0007,n=32):
    """Rękaw w widoku z oczu: gra rysuje tylko trójkąty z wierzchołkiem ważonym na przedramię. Jeden rząd długich trójkątów od łokcia do ramienia
    spełnia ten warunek, więc w widoku z oczu rękaw ciągnie się poza łokieć i zgina z ramieniem. W widoku zza pleców leży 1,6 do 4 mm pod rękawem."""
    ix=base()['ix'];PP=[];NN=[];TT=[];WW=[];o=0;t=np.linspace(0,2*np.pi,n,endpoint=False);rr=np.linspace(.015,.09,300)
    for s,b in((-1,'L'),(1,'R')):
        R=[]
        for x,d in((x0,inn),(x1,.004)):
            v=np.stack([at(K,np.stack([np.full(300,s*x),ACy(x)+rr*np.cos(a),ACz(x)+rr*np.sin(a)],1)) for a in t]);r=np.array([rr[np.nonzero(q<0)[0][-1]] for q in v])-d;R.append(np.stack([np.full(n,s*x),ACy(x)+r*np.cos(t),ACz(x)+r*np.sin(t)],1))
        P=np.concatenate(R);N=np.stack([0*t,np.cos(t),np.sin(t)],1);N=np.concatenate([N,N]);T=[]
        for i in range(n): j=(i+1)%n;T+=[(i,j,n+i),(j,n+j,n+i)]
        T=np.array(T);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);k=(f*N[T].mean(1)).sum(1)<0;T[k]=T[k][:,::-1];W=weights(P);u,l=ix[f'J_Bip_{b}_UpperArm'],ix[f'J_Bip_{b}_LowerArm']
        l_=np.maximum(W[:n,l]/(W[:n,u]+W[:n,l]+1e-9),.56);W[:]=0;W[:n,l]=l_;W[:n,u]=1-l_;W[n:,u]=1 # tylko ramię i przedramię: innych kości widok z oczu nie ustawia
        PP.append(P);NN.append(N);TT.append(T+o);WW.append(W);o+=len(P)
    T=np.concatenate(TT);return Part('przedłużka rękawa','Tops',(np.concatenate(PP),np.concatenate(NN),T,np.ones(len(T),bool)),paint,np.concatenate(WW),px=.6)
def konce(l,r): return lambda P:np.where(P[:,0]<0,-P[:,0]-l,P[:,0]-r)
def promien(l,r):
    """Dodatek do promienia rękawa osobno dla lewej i prawej ręki."""
    return lambda X,p:np.where(X<0,l(np.abs(X)),r(np.abs(X)))
def paczka(c,X_,Y_,R,tlo,ko,maly=False):
    """Znak kuriera: paczka w rzucie z ukosa, przewiązana taśmą, w pierścieniu."""
    kr=lambda r,n=72:[(X_+r*np.cos(t),Y_+r*np.sin(t)) for t in np.linspace(0,2*np.pi,n)];c.poly(kr(R)[:-1],tlo,sm=False);c.line(kr(R*.89),R*.13,ko,sm=False)
    a=R*.53;h=R*.30;v=R*.50;q=lambda *L:[(X_+x,Y_+y+R*.10) for x,y in L] # wierzch, lewa i prawa ściana
    c.poly(q((0,h*1.45),(a,h*.72),(0,0),(-a,h*.72)),ko,sm=False);c.poly(q((-a,h*.72),(0,0),(0,-v),(-a,-v+h*.72)),ko*.84,sm=False);c.poly(q((a,h*.72),(0,0),(0,-v),(a,-v+h*.72)),ko*.66,sm=False)
    w=R*.045;c.line(q((-a,h*.72),(0,0),(a,h*.72)),w,tlo,sm=False);c.line(q((0,0),(0,-v)),w,tlo,sm=False)
    t=.36;c.poly(q((-a*(1-t),h*.72*(1-t)),(-a*(1-t)+a*.26,h*.72*(1-t)-h*.72*.26),(a*.62+0*a,h*1.45-h*.73*.62),(a*.36,h*1.45-h*.73*.36)),tlo,sm=False);c.poly(q((-a*(1-t),h*.72*(1-t)),(-a*(1-t)+a*.26,h*.72*(1-t)-h*.72*.26),(-a*(1-t)+a*.26,h*.72*(1-t)-h*.72*.26-v*.42),(-a*(1-t),h*.72*(1-t)-v*.42)),tlo,sm=False)
