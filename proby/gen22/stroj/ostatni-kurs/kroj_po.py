"""Poprawki po ocenie sędziów, wspólne dla A_po, B_po, C_po. Stare pliki (kroj.py, wA.py...) zostają bez zmian."""
from kroj import *
import kroj as _k
XS=(-1,1) # -1 = lewa ręka Seki, 1 = prawa
def pola_po(d=.012):
    """Pole ciała z biodrami węższymi o d na stronę. Skóra pod spodniami i tak jest usuwana, więc nic nie przebija."""
    F,g=pola();X,Y,Z=g;w=ss(.60,.78,Y)*(1-ss(.905,.985,Y))*ss(.05,.12,np.abs(X));return (F+d*w).astype(np.float32),g
def pod_spodem(y0,y1):
    """Obszar skóry zakrytej zawsze (niezależnie od pola): po zwężeniu bioder dawna skóra leży na zewnątrz materiału."""
    F=base()['F'];return (np.full_like(F,-1.),lambda P:(P[:,1]>y0)&(P[:,1]<y1)&(np.abs(P[:,0])<.20))
_w={}
def wagi_po(P):
    """Wagi gładkie w pasie i udach (średnia z ok. 2,5 cm, bez mieszania nóg poniżej kroku), żeby pachwina nie łamała się w klin."""
    W=weights(P);k=np.nonzero((P[:,1]>.36)&(P[:,1]<1.06)&(np.abs(P[:,0])<.24))[0]
    if not len(k): return W
    if not _w:
        c=base();t,b=c['tb'];r=np.random.default_rng(5);i=np.nonzero((c['S'][:,1]>.28)&(c['S'][:,1]<1.14)&(np.abs(c['S'][:,0])<.20))[0];i=r.choice(i,24000,False);_w['S']=c['S'][i];_w['W']=(c['W'][c['T'][t[i]]]*b[i][...,None]).sum(1).astype(np.float32);_w['kd']=cKDTree(_w['S'])
    Q=P[k];d,j=_w['kd'].query(Q,k=260,workers=2);sg=.026;w=np.exp(-(d**2-d[:,:1]**2)/(2*sg*sg));x=_w['S'][j][...,0];same=np.sign(x)==np.sign(Q[:,:1]);mix=ss(.76,.90,Q[:,1])[:,None];w=w*np.where(same,1,mix);w/=w.sum(1,keepdims=True)+1e-12
    N=np.zeros((len(k),W.shape[1]),np.float32)
    for s in range(0,len(k),2000): N[s:s+2000]=(w[s:s+2000,:,None]*_w['W'][j[s:s+2000]]).sum(1)
    a=(ss(.36,.46,Q[:,1])*(1-ss(1.0,1.06,Q[:,1])))[:,None];W[k]=W[k]*(1-a)+N*a;return W
def krok(p):
    """Normalne w kroku skierowane do przodu i do tyłu: bez jasnej plamy światła obrysowego po wewnętrznej stronie uda."""
    x,y,z=p.P.T;k=ss(.66,.74,y)*(1-ss(.90,.94,y))*(1-ss(.045,.085,np.abs(x)));k=k*np.clip(np.abs(p.N[:,0])+np.maximum(-p.N[:,1],0),0,1);T=np.stack([p.N[:,0]*.25,p.N[:,1]*0,np.where(z<.0,-1.,1.)*ss(0,.012,np.abs(z))],1);N=p.N*(1-k[:,None])+T*k[:,None];p.N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9);return p
def pacha(P,W,r=.026):
    """Wagi pod pachą uśrednione w kuli 2,6 cm: rękaw przechodzi w bok kurtki łagodnie, zamiast rozciągać kilka krótkich krawędzi."""
    ax=np.abs(P[:,0]);a=ss(.095,.115,ax)*(1-ss(.175,.215,ax))*ss(1.10,1.13,P[:,1])*(1-ss(1.215,1.250,P[:,1]));k=np.nonzero(a>0)[0]
    if not len(k): return W
    D=np.random.default_rng(9).normal(size=(28,3));D/=np.linalg.norm(D,axis=1,keepdims=True);D*=r*np.cbrt(np.linspace(.05,1,28))[:,None];o=sum(weights(P[k]+d) for d in D)/28;W=W.copy();W[k]=W[k]*(1-a[k,None])+o*a[k,None];return W
def dokoncz(parts):
    for p in parts:
        if p.W is None: p.W=wagi_po(p.P)
        if p.W is not None and p.mat=='Tops' and 'przedłużka' not in p.name: p.W=pacha(p.P,p.W)
        if p.name in('spodnie',): krok(p)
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
