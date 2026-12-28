"""Wersja 1: wychyla się ze ściany, prawa ręka oparta o kołnierz stalowy, proteza z igłą nad ulicą."""
from buduj import *
def zbuduj(w='rzezba'):
    z=Zbior(); c=Cialo(); X=(1,0,0); r={}
    if w=='rzezba':
        r['C_Hips']=('+',obr(X,34)); r['C_Spine']=('+',obr(X,4)); r['C_Chest']=('+',obr((.9,.35,0),3)); r['C_UpperChest']=('+',obr((1,.3,0),2)); r['C_Neck']=('+',obr((1,.4,0),-6)@obr((0,1,0),7)); r['C_Head']=('+',obr((1,0,0),6)@obr((0,1,0),9)@obr((0,0,1),-5))
        r['R_Shoulder']=('+',obr((0,0,1),4)); ua=('=',cel((-1,0,0),(-.52,-.80,.30))); fa=('=',cel((-1,0,0),(-.10,-.80,.62))); ha=('=',cel((-1,0,0),(.05,-.45,.90))@obr((1,0,0),-35))
        r['L_Shoulder']=('+',obr((0,0,1),4)@obr((0,1,0),-10)); k1,k2=(.80,-.36,.48),(.10,-.12,1.); dl=((.05,-.30,1.),(.25,.9,.25))
    else:   # płaskorzeźba: postać prosto, obie ręce przed piersią, nić napięta między nimi
        r['C_Hips']=('+',obr(X,8)); r['C_Chest']=('+',obr((.8,.5,0),5)); r['C_Neck']=('+',obr((1,.4,0),6)@obr((0,1,0),9)); r['C_Head']=('+',obr((1,0,0),10)@obr((0,1,0),10)@obr((0,0,1),-6))
        ua=('=',cel((-1,0,0),(-.42,-.88,.20))); fa=('=',cel((-1,0,0),(.62,.12,.74))); ha=('=',cel((-1,0,0),(.75,.30,.55))@obr((1,0,0),-60))
        r['L_Shoulder']=('+',obr((0,0,1),6)); k1,k2=(.90,-.42,.22),(-.02,.93,.42); dl=((-.10,1.,.22),(.35,-.1,.95))
    r['R_UpperArm'],r['R_LowerArm'],r['R_Hand']=ua,fa,ha
    for n,g in (('Index',18),('Middle',24),('Ring',30),('Little',34)):
        for k in '123': r[f'R_{n}{k}']=('+',obr((0,0,1),g*(.6 if w=='rzezba' else 1.1)))
    r['R_Thumb1']=('+',obr((0,1,0),-14))
    c.poza(r); sw,gl=glowa(z,c)
    # skóra: prawa ręka i przedramię, lewy bark do styku
    SL=c.rest[c.im['J_Bip_L_UpperArm']]
    for p,n,W,t in c.cz['skora']:
        ok=(p[:,1]>1.0)&(p[:,1]<1.425)&(p[:,0]<SL[0]+.045)&~((np.abs(p[:,0])<.115)&(p[:,1]<1.33)); 
        if ok[t].all(1).sum()<5: continue
        p,n,W,t=zostaw(p,n,W,t,ok); z.dodaj('skora',c.skin(p,W),t[:,::-1],'skora',nor=c.kier(n,W),gr='cialo')
    # koszula: tors i prawy rękaw; lewy odcięty przy barku
    P,N,W,T=c.cz['koszula'][0]; ok=(P[:,0]<SL[0]-.012)&(P[:,1]<1.455)&~((np.abs(P[:,0])<.075)&(P[:,1]>1.40)&(P[:,2]>0)); p,n,Wk,t=zostaw(P,N,W,T,ok); z.dodaj('koszula',c.skin(p,Wk),t[:,::-1],'koszula',nor=c.kier(n,Wk),gr='koszula')
    for p,n,W,t in c.cz['spodnie']:
        ok=p[:,1]>.80; p,n,W,t=zostaw(p,n,W,t,ok); z.dodaj('spodnie',c.skin(p,W),t[:,::-1],'spod',nor=c.kier(n,W),gr='tors')
    siat,osT=fartuch(z,c)
    S=c.J('L_UpperArm'); k1,k2=unit(k1),unit(k2); E=S+k1*.262; Wr=E+k2*.245
    sk=1.12
    seg=lambda *a:[x*sk for x in a]
    P5=[((.030,.046,-.006),seg(.045,.040,.036),[(.45,.75,-.45),(.80,.35,-.55),(.95,-.05,-.45)],.0125),
        ((.090,.032,0),seg(.050,.036,.032),[(.95,.18,-.15),(.70,.15,-.72),(.35,.12,-.95)],.0118),
        ((.094,.010,0),seg(.056,.042,.040),[(1,.02,.18),(.98,.0,-.15),(.95,0,-.35)],.0118),
        ((.090,-.012,0),seg(.052,.040,.036),[(.97,-.18,.22),(.98,-.2,-.05),(.95,-.2,-.3)],.0112),
        ((.080,-.032,0),seg(.044,.032,.030),[(.88,-.45,.22),(.90,-.42,.0),(.9,-.4,-.2)],.0102)]
    kon,bok,f,nz=proteza(z,S+k1*.022,E,Wr,dl,P5,None,c)
    A=lambda n,q,ko,lit=0:z.dodaj(n,q[0],q[1],ko,lit=lit,gr='proteza',ostre=True)
    # końcówki narzędzi: pęseta (środkowy), lampka (serdeczny), ssak (mały)
    o,k,x=kon[2]; y=np.cross(k,x)
    for s in (1,-1): A('peseta',rura(np.array([o+x*.004*s,o+x*.009*s+k*.022,o+x*.0015*s+k*.055]),[.0045,.004,.0018],4),'metal')
    o,k,x=kon[3]; A('lampka',walec(o-k*.002,o+k*.016,.0105,.012,8),'ciemny'); A('lampka',walec(o+k*.016,o+k*.019,.0095,.009,8),'lampa',1.3)
    o,k,x=kon[4]; A('ssak',rura(np.array([o,o+k*.020,o+k*.040-nz*.008]),[.005,.0045,.003],5),'metal')
    # igła w chwycie kciuka i wskazującego
    ch=(kon[0][0]+kon[1][0])/2; d=unit(kon[0][0]-kon[1][0]); A('imadlo',loft([ch-d*.020,ch+d*.020],[.007,.007],[.007,.007],unit(np.cross(d,f)),unit(np.cross(d,np.cross(d,f))),6),'miedz')
    R=.062; xi=unit(-nz*.9+f*.35) if w=='rzezba' else unit(bok*1.0+f*.15); yi=unit(np.cross(np.cross(xi,bok if w=='rzezba' else f),xi)); yi=bok if w=='rzezba' else f; yi=unit(yi-xi*(yi@xi)); oczko,czub=igla(z,ch+xi*R*.0+yi*0-xi*R,xi,yi,R)
    # szwy: bark i szyja; świecąca nić w ściegach
    pk=[]; 
    b=unit(np.cross(k1,(0,.2,1))); q=np.cross(k1,b); sk_=[(o_['p'],o_['t'],o_['nor']) for o_ in z.l if o_['n']=='skora']; V=np.concatenate([a[t] for a,t,_ in sk_])
    for a in np.radians(np.arange(-20,215,23.5)):
        d=b*np.cos(a)+q*np.sin(a); 
        for g0,g1 in ((-.020,.002),):
            o1=S+k1*g0; r1=promien(np.array([o1]),np.array([d]),V)[0]; o2=S+k1*g1
            if np.isnan(r1) or r1>.09: continue
            e=np.cross(k1,d)*.006; p,t=rura(np.array([o1+d*(r1+.002)-e,o1+d*(r1+.007)+k1*.008,o2+d*(.068)+e]),[.0028,.0032,.0028],4); z.dodaj('szew',p,t,'nic',lit=1.15,gr='szwy')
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
        d=unit(np.array([a[0],0,a[2]+1.6])); s_=np.cross(d,(0,1,0)); p,t=rura(sw(np.array([a+d*.12-s_*.75-[0,.15,0],a+d*.42,a+d*.12+s_*.75+[0,.15,0]]))[0],[.0026,.003,.0026],4); z.dodaj('szew',p,t,'nic',lit=1.15,gr='szwy')
    return z,c,dict(oczko=oczko,czub=czub,S=S,E=E,W=Wr,pas=c.J('C_Hips'),rd=c.J('R_Hand'),glowa=sw(np.array([[0,9.,0]]))[0][0],kon=[k[0] for k in kon])
def zapisz(z,m,pl):
    o={}
    for i,q in enumerate(z.l):
        o[f'{i}_p']=q['p']; o[f'{i}_t']=q['t']; 
        if q['nor'] is not None: o[f'{i}_n']=q['nor']
        if q['uv'] is not None: o[f'{i}_uv']=q['uv']
        o[f'{i}_m']=json.dumps({k:q[k] for k in ('n','kol','tex','lit','gr','ostre')})
    np.savez(pl,punkty=json.dumps({k:np.asarray(v).tolist() for k,v in m.items()}),**o)
if __name__=='__main__':
    for w in sys.argv[1:] or ['rzezba','plaska']:
        z,c,m=zbuduj(w); zapisz(z,m,f'{H}/g/{w}.npz'); g={}
        for q in z.l: g[q['gr']]=g.get(q['gr'],0)+len(q['t'])
        print(w,g,{k:np.round(v,2).tolist() for k,v in m.items() if k!='kon'})
