"""Wersja 1: wychyla się ze ściany, prawa ręka oparta o kołnierz stalowy, proteza z igłą nad ulicą."""
from buduj import *
def zbuduj(w='rzezba'):
    z=Zbior(); c=Cialo(); X=(1,0,0); r={}
    if w=='rzezba':
        r['C_Hips']=('+',obr(X,34)); r['C_Spine']=('+',obr(X,4)); r['C_Chest']=('+',obr((.9,.35,0),3)); r['C_UpperChest']=('+',obr((1,.3,0),2)); r['C_Neck']=('+',obr((1,.4,0),-6)@obr((0,1,0),7)); r['C_Head']=('+',obr((1,0,0),6)@obr((0,1,0),9)@obr((0,0,1),-5))
        ua=('=',cel((-1,0,0),(-.32,-.90,.26))); fa=('=',cel((-1,0,0),(.16,-.42,.89))); ha=('=',cel((-1,0,0),(.38,-.30,.87))@obr((1,0,0),-70))
        r['L_Shoulder']=('+',obr((0,0,1),4)@obr((0,1,0),-10)); k1,k2=(.84,-.40,.36),(.04,-.02,1.); dl=((.02,-.22,1.),(.35,.9,.2))
    elif w=='plaska':   # płaskorzeźba: wąski kadr, proteza uniesiona przed bark
        r['C_Hips']=('+',obr(X,4)); r['C_Chest']=('+',obr((.7,-.6,0),7)); r['C_Neck']=('+',obr((1,-.2,0),6)); r['C_Head']=('+',obr((1,0,0),13)@obr((0,1,0),-3)@obr((0,0,1),-7))
        ua=('=',cel((-1,0,0),(-.24,-.96,.08))); fa=('=',cel((-1,0,0),(.1,-.97,.2))); ha=fa
        r['L_Shoulder']=('+',obr((0,0,1),2)); k1,k2=(.56,-.78,.28),(-.34,.50,.78); dl=((-.90,-.22,.22),(.12,-.10,1.))
    else:   # mural: głowa w trzech czwartych, przedramię w poprzek pod oknem, dłoń szyje mur
        r['C_Hips']=('+',obr(X,4)); r['C_Neck']=('+',obr((1,.0,0),4)); r['C_Head']=('+',obr((1,0,0),12)@obr((0,1,0),20)@obr((0,0,1),-10))
        ua=('=',cel((-1,0,0),(-.35,-.92,.10))); fa=('=',cel((-1,0,0),(.2,-.95,.2))); ha=fa
        k1,k2=(.66,-.36,.66),(-.985,-.12,.10); dl=((-.75,-.62,.12),(-.25,.35,.90))
    r['R_UpperArm'],r['R_LowerArm'],r['R_Hand']=ua,fa,ha
    for n,g in (('Index',18),('Middle',24),('Ring',30),('Little',34)):
        for k in '123': r[f'R_{n}{k}']=('+',obr((0,0,1),g*(.6 if w=='rzezba' else 1.1)))
    r['R_Thumb1']=('+',obr((0,1,0),-14))
    c.poza(r); sw,gl=glowa(z,c)
    if w=='mural': pass
    # skóra: prawa ręka i przedramię, lewy bark do styku
    SL=c.rest[c.im['J_Bip_L_UpperArm']]
    for p,n,W,t in c.cz['skora']:
        ok=(p[:,1]>1.0)&(p[:,1]<1.44)&(p[:,0]<SL[0]+.045)&~((np.abs(p[:,0])<.12)&(p[:,1]<1.27)); 
        if ok[t].all(1).sum()<5: continue
        p,n,W,t=zostaw(p,n,W,t,ok); q_=c.skin(p,W); nn_=c.kier(n,W); m=p[t].mean(1); tk=((m[:,0]<.028)&(m[:,0]>-.17))|((m[:,0]<.125)&(m[:,0]>-.17)&(m[:,1]<1.335))
        for mm,kk in ((~tk,'skora'),(tk,'koszula')):
            if mm.any(): z.dodaj('skora' if kk=='skora' else 'golf',q_+(nn_*.0025 if kk!='skora' else 0),t[mm],kk,nor=nn_,gr='cialo')
    # koszula: tors i prawy rękaw; lewy odcięty przy barku
    P,N,W,T=c.cz['koszula'][0]; ok=(P[:,0]<SL[0]-.012)&(P[:,1]<1.455)&~((np.abs(P[:,0])<.075)&(P[:,1]>1.40)&(P[:,2]>0))&~((np.abs(P[:,0])<.10)&(P[:,1]<1.36)&(P[:,2]>0))&~((P[:,0]>.028)&(P[:,1]>1.30)); p,n,Wk,t=zostaw(P,N,W,T,ok); z.dodaj('koszula',c.skin(p,Wk),t,'koszula',nor=c.kier(n,Wk),gr='koszula')
    for p,n,W,t in c.cz['spodnie']:
        ok=p[:,1]>.80; p,n,W,t=zostaw(p,n,W,t,ok); z.dodaj('spodnie',c.skin(p,W),t,'spod',nor=c.kier(n,W),gr='tors')
    siat,osT=fartuch(z,c)
    S=c.J('L_UpperArm'); k1,k2=unit(k1),unit(k2); E=S+k1*.262; Wr=E+k2*.245
    sk=1.12
    seg=lambda *a:[x*sk for x in a]
    P5=[((.030,.046,-.006),seg(.045,.040,.036),[(.45,.75,-.45),(.80,.35,-.55),(.95,-.05,-.45)],.0125),
        ((.090,.032,0),seg(.050,.036,.032),[(.95,.18,-.15),(.70,.15,-.72),(.35,.12,-.95)],.0118),
        ((.094,.010,0),seg(.056,.042,.040),[(1,.02,.18),(.98,.0,-.15),(.95,0,-.35)],.0118),
        ((.090,-.012,0),seg(.052,.040,.036),[(.97,-.18,.22),(.98,-.2,-.05),(.95,-.2,-.3)],.0112),
        ((.080,-.032,0),seg(.044,.032,.030),[(.88,-.45,.22),(.90,-.42,.0),(.9,-.4,-.2)],.0102)]
    if w=='mural': # szczypce: wskazujący i kciuk schodzą się na igle, oba w płaszczyźnie obrazu
        P5[0]=((.030,.042,.022),[.056,.045,.040],[(.80,.60,.16),(.97,.24,.06),(.95,-.30,.0)],.0135)
        P5[1]=((.088,.028,.012),[.054,.036,.034],[(.99,-.10,.12),(.90,.44,.05),(-.12,.99,.0)],.0125)
        P5[2]=((.092,.006,0),[.056,.042,.036],[(.96,-.26,.10),(.96,-.26,-.10),(.90,-.34,-.2)],.0118)
        P5[3]=((.088,-.014,0),[.052,.040,.034],[(.88,-.46,.12),(.88,-.46,-.05),(.84,-.5,-.2)],.0112)
        P5[4]=((.078,-.034,0),[.044,.032,.030],[(.72,-.68,.12),(.74,-.66,.0),(.74,-.62,-.2)],.0102)
    kon,bok,f,nz=proteza(z,S+k1*.022,E,Wr,dl,P5,None,c)
    A=lambda n,q,ko,lit=0:z.dodaj(n,q[0],q[1],ko,lit=lit,gr='proteza',ostre=True)
    # końcówki narzędzi: pęseta (środkowy), lampka (serdeczny), ssak (mały)
    o,k,x=kon[2]; y=np.cross(k,x)
    for s in (1,-1): A('peseta',rura(np.array([o+x*.004*s,o+x*.009*s+k*.022,o+x*.0015*s+k*.055]),[.0045,.004,.0018],4),'metal')
    o,k,x=kon[3]; A('lampka',walec(o-k*.002,o+k*.016,.0105,.012,8),'ciemny'); A('lampka',walec(o+k*.016,o+k*.019,.0095,.009,8),'lampa',1.3)
    o,k,x=kon[4]; A('ssak',rura(np.array([o,o+k*.020,o+k*.040-nz*.008]),[.005,.0045,.003],5),'metal')
    # igła w chwycie kciuka i wskazującego
    ch=(kon[0][0]+kon[1][0])/2; d=unit(kon[0][0]-kon[1][0]); A('imadlo',loft([ch-d*.020,ch+d*.020],[.007,.007],[.007,.007],unit(np.cross(d,f)),unit(np.cross(d,np.cross(d,f))),6),'miedz')
    R=.062
    if w=='rzezba': xi=unit(-nz*.9+f*.35); yi=unit(bok-xi*(xi@bok))
    elif w=='plaska': R=.056; xi=unit(np.array([.15,1,.12])); yi=unit(np.array([-1,.15,.0]))
    else: R=.070; ch=ch+nz*.012; xi=unit(bok*1.+f*.25); yi=unit(np.cross(nz,xi))
    oczko,czub=igla(z,ch-xi*R,xi,yi,R)
    # szwy: bark i szyja; świecąca nić w ściegach
    pk=[]; 
    b=unit(np.cross(k1,(0,.2,1))); q=np.cross(k1,b); sk_=[(o_['p'],o_['t'],o_['nor']) for o_ in z.l if o_['n']=='skora']; V=np.concatenate([a[t] for a,t,_ in sk_])
    for a in np.radians(np.arange(0,360,30)):
        d=b*np.cos(a)+q*np.sin(a); 
        if d[2]<-.55 or d[1]<-.75: continue
        for g0,g1 in ((-.050,-.018),):
            o1=S+k1*g0; r1=promien(np.array([o1]),np.array([d]),V)[0]; o2=S+k1*g1
            if np.isnan(r1) or r1>.09: continue
            e=np.cross(k1,d)*.006; p,t=rura(np.array([o1+d*(r1+.002)-e,o1+d*(r1+.007)+k1*.008,o2+d*((promien(np.array([o2]),np.array([d]),V)[0] if promien(np.array([o2]),np.array([d]),V)[0]<.085 else .055)+.003)+e]),[.0036,.0042,.0036],4); z.dodaj('szew',p,t,'nic',lit=1.15,gr='szwy')
    # szyja: gniazda i przewody za kołnierz (jej lewa strona), szew wzdłuż mięśnia
    gz=np.load(H+'/g/glowa.npz'); Sk=gz['siatka'].reshape(-1,3); 
    def naszyi(x,y): 
        k=1-.13*ss(-1.,-3.5,np.array([y]))[0]; m=(np.abs(Sk[:,1]-y)<.5)&(Sk[:,0]<0); q=Sk[m]*[k,1,k]; an=np.arctan2(q[:,0],q[:,2]+1.6); i=np.argmin(np.abs(an-x)); return q[i]
    for an,y in ((-1.75,-1.4),(-2.15,-3.0)):
        o=naszyi(an,y); d=unit(np.array([o[0],0,o[2]+1.6])); 
        for rr,h,ko in ((1.05,.55,'ciemny'),(.72,1.1,'miedz')): p,t=walec(o-d*.4,o+d*h,rr,rr*.92,10); w_=.0; z.dodaj('gniazdo',sw(p)[0],t[:,::-1],ko,gr='wszczep',ostre=True)
        a=sw((o+d*1.0)[None])[0][0]; dk=unit(sw((o+d*3.)[None])[0][0]-a); e=c.J('L_Shoulder')+np.array([.035,.035,-.075]); p,t=rura(curve([a,a+dk*.035+np.array([0,.004,-.004]),a+dk*.050+np.array([.0,-.045,-.03]),e],7),.0062,6); z.dodaj('kabel',p,t,'ciemny',gr='wszczep')
    p0=[naszyi(-.95+.12*np.sin(k*2),-1.9-k*.75) for k in np.linspace(0,4,7)]
    for a in p0:
        d=unit(np.array([a[0],0,a[2]+1.6])); s_=np.cross(d,(0,1,0)); p,t=rura(sw(np.array([a+d*.12-s_*.75-[0,.15,0],a+d*.42,a+d*.12+s_*.75+[0,.15,0]]))[0],[.0034,.004,.0034],4); z.dodaj('szew',p,t,'nic',lit=1.15,gr='szwy')
    N_=lambda pk,r=.0052,b=3,kr=4: z.dodaj('nic',*rura(curve(pk,kr),r,b),'nic',lit=1.25,gr='nic')
    pr_=(c.J('R_Index3')+c.J('R_Thumb3'))/2
    if w=='rzezba': N_([oczko,oczko+np.array([-.02,-.12,-.03]),(oczko*.6+pr_*.4)*[1,0,1]+np.array([0,.80,-.03]),(oczko*.25+pr_*.75)*[1,0,1]+np.array([0,.80,.0]),pr_]); N_([pr_,pr_+np.array([-.05,-.09,-.10]),np.array([-.165,.80,.17]),np.array([-.13,.62,.012])])
    if w=='plaska': N_([oczko,oczko+np.array([-.03,-.07,.01]),np.array([-.05,1.16,.30]),np.array([-.09,1.06,.25]),np.array([-.06,1.0,.22])])
    if w=='rzezba':   # stalowy kołnierz w murze, z którego się wychyla
        o=np.array([0,.985,0]); X_,Y_,Z_=np.eye(3)
        for a0,a1,r0,r1,ko in ((-.02,.035,1.,1.,'metal'),(.035,.050,1.,.93,'proteza2')):
            p,t=loft([o+Z_*a0,o+Z_*a1],[.192*r0,.192*r1],[.192*r0,.192*r1],X_,Y_,20,3.2,False); z.dodaj('kolnierz_mur',p,t,ko,gr='mur',ostre=True)
        p,t=loft([o+Z_*.050,o+Z_*.018],[.179,.170],[.179,.170],X_,Y_,20,3.2,False); z.dodaj('kolnierz_mur',p,t[:,::-1],'ciemny',gr='mur',ostre=True)
        p,t=loft([o+Z_*.016,o+Z_*.018],[.172,.172],[.172,.172],X_,Y_,20,3.2,True); z.dodaj('kolnierz_mur',p,t,'ciemny',gr='mur',ostre=True)
        for i in range(8):
            a=np.radians(22.5+45*i); q=o+X_*np.sign(np.cos(a))*abs(np.cos(a))**.63*.184+Y_*np.sign(np.sin(a))*abs(np.sin(a))**.63*.184; p,t=walec(q+Z_*.045,q+Z_*.062,.011,.009,6); z.dodaj('sruba',p,t,'miedz',gr='mur',ostre=True)
    return z,c,dict(oczko=oczko,czub=czub,S=S,E=E,W=Wr,pas=c.J('C_Hips'),rd=c.J('R_Hand'),glowa=sw(np.array([[0,9.,0]]))[0][0],kon=[k[0] for k in kon],chwyt=ch)
def zapisz(z,m,pl):
    o={}
    for i,q in enumerate(z.l):
        o[f'{i}_p']=q['p']; o[f'{i}_t']=q['t']; 
        if q['nor'] is not None: o[f'{i}_n']=q['nor']
        if q['uv'] is not None: o[f'{i}_uv']=q['uv']
        o[f'{i}_m']=json.dumps({k:q[k] for k in ('n','kol','tex','lit','gr','ostre')})
    np.savez(pl,punkty=json.dumps({k:np.asarray(v).tolist() for k,v in m.items()}),**o)
if __name__=='__main__':
    for w in sys.argv[1:] or ['rzezba','plaska','mural']:
        z,c,m=zbuduj(w); zapisz(z,m,f'{H}/g/{w}.npz'); g={}
        for q in z.l: g[q['gr']]=g.get(q['gr'],0)+len(q['t'])
        print(w,g,{k:np.round(v,2).tolist() for k,v in m.items() if k!='kon'})
