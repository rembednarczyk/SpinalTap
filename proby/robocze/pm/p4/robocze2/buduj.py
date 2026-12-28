import sys, json; from postac import *
def fartuch(z,c):
    P,N,W,T=c.cz['koszula'][0]; ok=(np.abs(P[:,0])<.165)&(P[:,1]<1.42); V=P[T[ok[T].all(1)]]; tr=cKDTree(P)
    def pow(y,th,nad):
        o=np.stack([np.zeros_like(y),y,np.full_like(y,-.005)],1); d=np.stack([np.sin(th),0*th,np.cos(th)],1); r=promien(o,d,V); return r,o,d
    ys=np.concatenate([np.linspace(.99,1.30,14),np.linspace(1.325,1.405,5)]); kol=np.linspace(-1,1,25); G=[]; 
    # szerokość karczku w kątach: pełny do pach, wyżej asymetryczny: jej prawe ramię zakryte, lewe odsłonięte przy szyi
    pr=np.interp(ys,[.99,1.20,1.27,1.33,1.405],[-1.95,-1.9,-1.45,-1.25,-1.45]); le=np.interp(ys,[.99,1.18,1.25,1.31,1.36,1.405],[1.95,1.88,1.45,.95,.52,.38])
    yy=np.repeat(ys,len(kol)); th=np.concatenate([np.where(kol<0,-kol*a,kol*b) for a,b in zip(pr,le)]); r,o,d=pow(yy,th,0); r=r.reshape(len(ys),-1)
    for i in range(len(r)): 
        m=np.isnan(r[i]); 
        if m.any(): r[i][m]=np.interp(np.flatnonzero(m),np.flatnonzero(~m),r[i][~m]) if (~m).any() else r[i-1][m]
    r=gaussian_filter(r,(1.0,1.2),mode='nearest')+.017; rb=r-.010
    p=o+d*r.reshape(-1,1); w=W[tr.query(p)[1]]; w=gaussian_filter(w.reshape(len(ys),len(kol),-1),(1.5,1.5,0),mode='nearest').reshape(len(p),-1); q=c.skin(p,w); os_=np.array([c.skin(np.array([[0,y,0]]),W[tr.query([[0,y,.1]])[1]])[0] for y in ys]); t=naz(q,grid(len(ys),len(kol)),os_)
    z.dodaj('fartuch',q,t,'fartuch',gr='tors'); siatka=(ys,kol,q.reshape(len(ys),len(kol),3))
    # lamówka: ciemny pas na brzegach, zakładka z klamrami biegnąca skosem
    Q=siatka[2]; 
    def wstega(a,b,ko,gr_=.004,n='lamowka'):
        a,b=np.array(a),np.array(b); mid=(a+b)/2; nn=[]; 
        for i in range(len(a)): g_=mid[min(i+1,len(a)-1)]-mid[max(i-1,0)]; k=unit(np.cross(b[i]-a[i],g_)); nn.append(k)
        nn=np.array(nn); s0=cKDTree(os_).query(mid)[1]; f=np.sign((nn*(mid-os_[s0])).sum(1)); nn*=np.median(f); p=np.concatenate([a+nn*.001,a+nn*gr_,b+nn*gr_,b+nn*.001]); m=len(a); t=np.concatenate([grid(2,m)+k*m for k in range(3)]); z.dodaj(n,p,naz(p,t,os_),ko,gr='tors',ostre=True); return mid,nn
    lam=lambda e,i:(Q[:,e],Q[:,e]+(Q[:,i]-Q[:,e])*.55)
    wstega(*lam(0,1),'spod'); wstega(*lam(-1,-2),'spod')
    f=lambda i,x:np.array([np.interp(x,kol,Q[i,:,k]) for k in range(3)])
    xs=np.linspace(.50,.30,len(ys)); wstega([f(i,x) for i,x in enumerate(xs)],[f(i,x+.07) for i,x in enumerate(xs)],'fartuchC',.007,'zakladka')
    for i in (4,8,12): 
        m=f(i,xs[i]+.035); a=unit(f(i,xs[i]+.1)-f(i,xs[i]-.05)); b=unit(Q[i+1,12]-Q[i-1,12]); n=unit(np.cross(a,b)); n=n if n@(m-os_[i])>0 else -n; p,t=klocek(m+n*.010,a,b,n,.066,.020,.012); z.dodaj('klamra',p,t,'ciemny',gr='tors',ostre=True); p,t=klocek(m+n*.016+a*.012,a,b,n,.020,.028,.012); z.dodaj('klamra',p,t,'miedz',gr='tors',ostre=True)
    # wysoki kołnierz: stójka, z przodu rozchylona na jej lewą stronę
    nk=c.rest[c.im['J_Bip_C_Neck']]; b=26; a=np.linspace(np.radians(-318),np.radians(8),b); rg=[]; hs=[0,.35,.75,1.]; 
    for h in hs:
        rr=np.interp(h,[0,1],[.078,.071]); hh=np.interp(np.abs(np.degrees(a)+155),[0,100,163],[.080,.070,.036]); ro=1+.12*h*ss(120,163,np.abs(np.degrees(a)+155)); rg.append(np.stack([np.sin(a)*rr*.98*ro,np.full(b,nk[1]-.030)+h*hh+np.cos(a)*-.012,np.cos(a)*rr*1.05*ro+.004+(1-h)*.0],1))
    p=np.concatenate(rg)+[nk[0],0,nk[2]]; w=np.zeros((len(p),len(c.rest))); w[:,c.im['J_Bip_C_UpperChest']]=.72; w[:,c.im['J_Bip_C_Neck']]=.28; q=c.skin(p,w); o0=c.J('C_Neck'); t=naz(q,grid(len(hs),b),np.array([o0-[0,.05,0],o0+[0,.08,.0]])); z.dodaj('kolnierz',q,t,'kolnierz',gr='kolnierz'); w2=q+(np.repeat([[0,0,0]],len(q),0)); z.dodaj('kolnierz_sr',q-unit(q-o0)*.004,t[:,::-1],'fartuchC',gr='kolnierz')
    G=q.reshape(len(hs),b,3); g1=G[-1]; g0=G[-1]+(G[-2]-G[-1])*.30; n_=unit(g1-o0); p=np.concatenate([g0+n_*.001,g0+n_*.004,g1+n_*.004,g1+n_*.001]); t=np.concatenate([grid(2,b)+k*b for k in range(3)]); z.dodaj('lamowka',p,naz(p,t,np.array([o0-[0,.05,0],o0+[0,.08,.0]])),'spod',gr='kolnierz',ostre=True)
    return siatka,os_
def proteza(z,S,E,W_,dlon,palce,gora,c):
    """S,E,W: bark, łokieć, nadgarstek; dlon: (kierunek palców, normalna wierzchu dłoni); palce: lista kierunków."""
    A=lambda n,q,ko,lit=0,o=True:z.dodaj(n,q[0],q[1],ko,lit=lit,gr='proteza',ostre=o)
    d1,d2=unit(E-S),unit(W_-E); os_=unit(np.cross(d1,d2)); b1=unit(np.cross(d1,os_)); b2=unit(np.cross(d2,os_)); L1,L2=np.linalg.norm(E-S),np.linalg.norm(W_-E)
    # styk z ciałem: kołnierz, pierścień miedziany
    A('styk',loft([S-d1*.016,S+d1*.013],[.066,.066],[.071,.071],os_,b1,16),'ciemny'); A('styk',loft([S-d1*.024,S-d1*.015],[.060,.064],[.065,.069],os_,b1,16),'miedz')
    A('rdzen',loft([S+d1*.0,E],[.034,.030],[.034,.030],os_,b1,8),'ciemny')
    # osłona barku: skorupa
    q=np.array([.012,.018,.040,.066,.085]); A('bark',loft([S+d1*k-b1*.002 for k in q],[.050,.061,.064,.060,.050],[.055,.067,.070,.066,.055],os_,b1,12,2.6),'proteza')
    A('pas',loft([S+d1*.085,S+d1*.098],[.050,.048],[.056,.052],os_,b1,12,2.6),'miedz')
    q=np.array([.108,.125,.165,.205])*(L1/.255); A('ramie',loft([S+d1*k for k in q],[.044,.052,.050,.040],[.046,.054,.052,.042],os_,b1,10,3.2),'proteza')
    # łokieć: bęben w poprzek
    A('lokiec',walec(E-os_*.044,E+os_*.044,.046,b_=14),'ciemny')
    for s in (1,-1): A('lokiec',walec(E+os_*.044*s,E+os_*.052*s,.036,.034,12),'proteza2'); A('lokiec',walec(E+os_*.052*s,E+os_*.057*s,.018,.016,10),'miedz')
    # przedramię: duża skorupa, szpara świetlna, płyta
    A('rdzen',loft([E,W_],[.026,.022],[.026,.022],os_,b2,8),'ciemny')
    q=np.array([.045,.075,.125,.180,.212])*(L2/.235); A('przedramie',loft([E+d2*k for k in q],[.040,.052,.050,.040,.034],[.046,.058,.054,.042,.034],os_,b2,12,3.),'proteza')
    for s in (1,-1): 
        o=E+d2*.118*L2/.235+os_*.051*s; A('szpara',klocek(o,b2,d2,os_,.018,.090,.006),'ciemny'); A('szpara',klocek(o+os_*.003*s,b2,d2,os_,.008,.074,.004),'soczewka',1.1)
    o=E+d2*.10*L2/.235-b2*.056; A('plyta',klocek(o,os_,d2,b2,.052,.052,.012),'miedz')
    A('nadgarstek',loft([W_-d2*.018,W_+d2*.004],[.030,.030],[.028,.028],os_,b2,12),'miedz'); 
    # przewody z łokcia do nadgarstka
    for s in (-.018,.018): A('kabel',rura(curve([E-d1*.05+b1*.045+os_*s,E+b2*.062+d2*.02+os_*s,E+d2*.12+b2*.070+os_*s,W_-d2*.015+b2*.030+os_*s],5),.0065,5),'ciemny',o=False)
    # dłoń
    f,nz=dlon; f=unit(f); nz=unit(nz-f*(nz@f)); bok=np.cross(f,nz)  # bok: ku kciukowi
    A('dlon',loft([W_,W_+f*.018,W_+f*.055,W_+f*.088],[.026,.036,.046,.043],[.020,.022,.020,.016],bok,nz,10,3.4),'proteza'); A('grzbiet',klocek(W_+f*.052+nz*.021,bok,f,nz,.050,.044,.010),'proteza2')
    kon=[]
    for i,(baza,seg,kier_,r) in enumerate(palce):
        o=W_+f*baza[0]+bok*baza[1]+nz*baza[2]; A('przegub',walec(o-bok*r*1.1,o+bok*r*1.1,r*1.05,b_=8),'ciemny')
        for k,(L,kk) in enumerate(zip(seg,kier_)):
            kk=unit(f*kk[0]+bok*kk[1]+nz*kk[2]); x=unit(bok-kk*(bok@kk)) if abs(bok@kk)<.95 else unit(nz-kk*(nz@kk)); y=np.cross(kk,x); rr=r*(1-.13*k); 
            A('palec',loft([o+kk*rr*.7,o+kk*rr*1.1,o+kk*(L-rr*1.0),o+kk*(L-rr*.5)],[rr*.8,rr,rr*.88,rr*.6],[rr*.8,rr,rr*.88,rr*.6],x,y,7,3),'proteza' if k<2 else 'proteza2'); o=o+kk*L
            if k<len(seg)-1: A('przegub',walec(o-x*rr*1.0,o+x*rr*1.0,rr*.85,b_=8),'ciemny')
        kon.append((o,kk,x))
    return kon,bok,f,nz
def igla(z,o,x,y,R,gr=.007):
    """Igła chirurgiczna: łuk 200 stopni; zwraca oczko."""
    a=np.radians(np.linspace(-15,190,15)); p=np.array([o+x*np.cos(k)*R+y*np.sin(k)*R for k in a]); q=rura(p,np.linspace(gr,gr*.25,15),6); z.dodaj('igla',q[0],q[1],'igla',lit=.75,gr='igla'); return p[0],p[-1]
