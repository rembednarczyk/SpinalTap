import sys,time
from gbr import *
import sculpt as sc,headB as H,acc
from canvas import smooth
SKIN='#d79e7a';INK=hx('#3a1a1c');LN=hx('#7a4236');CACHE={}
def paint(cv,f=None,EY=(3.15,11.85),lid=None,EHW=1.42,MY=4.68,lipf=None,MHW=2.35,lids=True):
    """Rysunek twarzy: kreski z kości i miny, projektowane kształty cienia. Wspólny dla A i B (te same współrzędne w cm)."""
    ex,ey=EY;t=np.linspace(-1,1,17);lipf=lipf or H.lip;lid=lid or H.lid
    red=hx('#cf8465')
    cv.fill([(3.6,9.9),(5.2,9.7),(5.4,8.6),(4.2,7.8),(3.0,8.6)],red,.35,14,True)
    cv.ell((0,7.9),(1.5,.8),red,.0,a=.35,blur=10)
    # zarost: jednolity chłodniejszy ton z czystą granicą
    st=[(0,6.35),(1.5,6.45),(2.6,5.6),(3.15,4.6),(4.1,5.0),(5.3,6.6),(6.1,8.4),(6.9,8.6),(6.9,4),(5.6,1.8),(3.4,.2),(1.6,-.6),(0,-.8)]
    cv.fill(st+[(-x,y) for x,y in st[::-1]][1:-1],hx('#b98a76'),.45,6);cv.ell((0,3.35),(1.0,.36),hx(SKIN),0,a=.6,blur=4)
    rng=np.random.default_rng(3)
    for _ in range(520):
        x=rng.uniform(-5.6,5.6);y=rng.uniform(-.2,6.3);a=abs(x);top=np.interp(a,[0,1.5,2.6,3.2,4.1,5.3,6],[6.2,6.3,5.5,4.4,4.8,6.4,8]);bot=np.interp(a,[0,2.6,3.9,5,6],[0,.4,1.1,2,3.6])
        if y>top-.1 or y<bot or (a<2.5 and 3.3<y<5.55): continue
        l=rng.uniform(.13,.24);cv.stroke([(x,y),(x+rng.uniform(-.05,.05),y-l)],.045,hx('#d9d3cc') if rng.random()<.6 else hx('#5a4a4c'),.8,(.5,.1))
    # --- kształty cienia
    cv.shade([(0,7.35),(1.0,7.3),(1.75,7.25),(1.55,6.95),(.9,6.75),(0,6.6),(-.9,6.75),(-1.55,6.95),(-1.75,7.25),(-1.0,7.3)],40)
    cv.shade([(-1.5,3.65),(-.6,3.45),(.6,3.45),(1.5,3.65),(.9,3.05),(0,2.85),(-.9,3.05)],10)       # pod dolną wargą
    cv.shade([(1.0,12.9),(1.9,13.35),(3.4,13.35),(4.7,12.9),(5.0,12.1),(4.4,12.55),(3.1,12.75),(1.9,12.45),(1.35,11.7)],20,mirror=True) # oczodół
    cv.shade([(-2.1,4.62),(-.9,4.75),(0,4.62),(.9,4.75),(2.2,4.8),(1.0,5.28),(.3,5.42),(0,5.3),(-.3,5.42),(-1.0,5.2)],25) # górna warga
    cv.shade([(2.02,7.8),(2.5,6.95),(2.95,5.8),(3.02,5.0),(3.12,5.8),(2.75,6.95)],0,mirror=True)
    cv.shade([(1.25,7.9),(1.65,7.75),(1.82,7.45),(1.55,7.4),(1.25,7.5)],0,mirror=True)
    # czysta plama światła na policzku po stronie cienia
    # --- kreski
    S=cv.stroke
    S([(1.0,8.35),(1.62,8.25),(1.92,7.75),(1.75,7.25),(1.3,7.12)],.13,INK,1,(.0,.4),True) # skrzydełko
    cv.ell((.78,7.12),(.36,.15),INK,-12,mirror=True);S([(-.45,6.98),(0,6.88),(.45,6.98)],.09,INK,.9)
    S([(1.98,8.0),(2.5,7.0),(2.95,5.8),(3.02,4.9)],.10,INK,.9,(.1,0),True)     # bruzda
    S([(2.95,4.4),(3.1,3.6),(2.85,2.9)],.08,LN,.9,(.0,0),True)
    S([(-1.0,3.12),(0,2.92),(1.0,3.12)],.09,INK,.8)
    # usta
    c=np.linspace(-1,1,13);yl=MY+lipf(c);S(np.stack([MHW*c,yl],1),.17,INK,1,(.55,.55));S([(MHW*.96,yl[-1]-.12),(MHW*1.07,yl[-1]+.10),(MHW*1.06,yl[-1]+.34)],.10,INK,.95);S([(-MHW*.98,yl[0]+.10),(-MHW*1.05,yl[0]-.16)],.09,INK,.9)
    cv.fill([(-1.9,4.55),(-.8,4.5),(0,4.42),(.8,4.5),(1.95,4.72),(1.2,3.95),(.5,3.72),(-.5,3.72),(-1.2,3.9)],hx('#b9695c'),.60,3)
    cv.fill([(-1.9,4.66),(-.9,4.8),(0,4.7),(.9,4.8),(2.0,4.85),(.9,5.22),(.32,5.38),(0,5.26),(-.32,5.38),(-.9,5.18)],hx('#a85a50'),.55,3)
    S([(-.85,3.62),(0,3.5),(.85,3.62)],.07,INK,.55)
    # oczy: gruba górna powieka, fałd, dolna kreska, worek
    for sg in(1,-1):
        up,lo=lid(t,sg);X=ex+EHW*t;q=lambda a,b:np.stack([sg*a,ey+b],1)
        if lids:
            S(q(np.append(X,[X[-1]+.28]),np.append(up+.07,[up[-1]-.10])),.27,INK,1,(.30,.25),belly=.6);S(q(X[4:],lo[4:]-.03),.065,INK,.9,(.0,.6))
        S(q(X[1:]+.05,up[1:]+.36+.05*t[1:]),.085,INK,.9,(.1,.0));S(q(X[2:-2],lo[2:-2]-.42),.08,INK,.8,(0,0));S(q(X[5:]-.1,lo[5:]-.78),.07,LN,.8,(0,0))
        for dy,l in((.28,.75),(-.05,.95),(-.42,.8)): S([(sg*(ex+EHW+.55),ey+dy*.5),(sg*(ex+EHW+.55+l*.5),ey+dy*1.0+.02),(sg*(ex+EHW+.55+l),ey+dy*1.9-.06)],.065,LN if dy else INK,.85,(.2,0))
    # brwi: jedna bryła z postrzępionym brzegiem, prawa (+x) uniesiona
    for sg,L,A in((1,.52,.34),(-1,-.16,.06)):
        top=[(.95,13.45),(1.7,13.98+L*.6),(3.0,14.25+L+A),(4.3,14.05+L+A*.6),(5.45,13.25+L*.5)];bot=[(5.45,13.25+L*.5),(4.3,13.62+L+A*.4),(3.0,13.68+L+A*.6),(1.75,13.35+L*.5),(1.0,12.98)]
        cv.fill([(sg*x,y) for x,y in np.vstack([smooth(top),smooth(bot)])],hx('#4c464e'),1,0,smoothed=False)
        r=np.random.default_rng(7);tp=smooth(top,16);bt=smooth(bot,16)[::-1]
        for _ in range(20):
            i=r.integers(2,len(tp)-14);k=r.random();p=tp[i]*k+bt[i]*(1-k);j=min(i+14,len(tp)-1);e=tp[j]*(k*.7+.3)+bt[j]*(.7-k*.7);S([(sg*p[0],p[1]),(sg*(p[0]+e[0])/2,(p[1]+e[1])/2+.05),(sg*e[0],e[1])],.10,hx('#b9b4b2') if r.random()<.7 else hx('#2b2730'),1,(.4,0))
    # czoło: dwie linie nad uniesioną brwią, jedna przez środek; lwia zmarszczka
    S([(.6,15.75),(1.9,16.05),(3.4,16.15),(4.7,15.75)],.075,INK,.8,(0,0));S([(1.4,16.75),(2.8,17.0),(4.0,16.85)],.065,LN,.9,(0,0));S([(-3.3,15.45),(-1.8,15.55),(-.4,15.35)],.06,LN,.8,(0,0))
    S([(.62,14.3),(.72,13.7),(.5,13.1)],.09,INK,.85,(0,.1));S([(-.75,14.0),(-.62,13.4)],.07,LN,.9,(0,0))
    # wiek: obwisły policzek przy żuchwie, kreska worka, kreska kości policzkowej
    S([(3.55,3.7),(3.75,2.8),(4.05,2.0)],.07,INK,.75,(0,.1),True)
    cv.shade([(2.0,11.1),(3.2,10.85),(4.5,11.1),(3.9,10.72),(3.0,10.6),(2.3,10.8)],20,mirror=True)
    # kreskowanie i błyski
    for i in range(5): S([(4.75+i*.22,8.35-i*.05),(4.45+i*.22,7.55-i*.05)],.05,INK,.55,(.0,.0),True)
    cv.fill([(-.22,8.55),(.02,8.75),(-.02,8.25),(-.25,8.1)],hx('#fff0dc'),.95);cv.fill([(-1.05,4.18),(-.5,4.22),(-.2,4.12),(-.6,4.05)],hx('#ffdccb'),.9)
    cv.fill([(-4.9,10.0),(-4.1,9.75),(-3.6,9.75),(-4.3,10.05)],hx('#ffe6cf'),.8)
def neck(cv):
    # krawędź żuchwy i cień pod nią w rzucie z boku (z,y)
    for q in(1,-1): cv.stroke([(4.6,.55),(2.3,1.65),(-.2,3.2),(-1.2,5.2),(-1.5,7.0)],.12,INK,.9,(0,.2),view=q);cv.stroke([(3.9,8.2),(3.2,7.0),(2.9,5.6)],.07,LN,.8,(0,0),view=q)
    for sg in(1,-1):
        cv.stroke([(sg*4.7,-2.2),(sg*3.7,-4.6),(sg*2.3,-7.8)],.09,INK,.8,(0,.1));cv.stroke([(sg*1.0,-3.9),(sg*.75,-4.9),(sg*.35,-5.4)],.07,INK,.7,(0,0))
def deep(sh,P,N):
    """Najgłębszy ton pod żuchwą z położenia teksela, więc granica jest jedną krzywą."""
    x,y,z=P[...,0],P[...,1],P[...,2];yj=np.interp(z,[-3,-1.3,-.4,2.2,5.2,7.6],[7.6,5.6,3.3,1.6,.15,-.25]);d=yj-y;wd=3.0*sc.ss(-1.2,2.5,z)-.55*np.abs(x)/5
    m=(d>.10)&(d<np.maximum(wd,0))&(z>-3)&(y<6)&(z<8.6);from scipy.ndimage import gaussian_filter
    m=gaussian_filter(m.astype(np.float32),1.2);return sh*(1-m)
def texpos(size):
    a=(np.arange(size)+.5)/size;U,V=np.meshgrid(a,a);u=np.interp(U.ravel(),H._gu[1],H._gu[0]);v=np.interp(-V.ravel(),-H._gv[1],H._gv[0]);q=np.stack([u,v],1);return H.SK.at(q).reshape(size,size,3),H.SK.at(q,H.SK.N).reshape(size,size,3)
def patch():
    """Skóra pod wszczepem i uchem: łata z rzeźby (droga A nie ma tam siatki)."""
    ps=[]
    for sg in(1,-1):
        z,y=np.meshgrid(np.linspace(-5,2.2,8),np.linspace(1.5,14,9));P=CACHE['s'](np.stack([z.ravel(),y.ravel()],1),sg)-[sg*.12,0,0];T=acc.grid(9,8);N=acc.nrm(P,T);N=N*np.sign((N[:,0]*sg).sum());ps.append(Part('łata',sc.world(P),N*[1,1,-1],None,T,Mat(col=hx(SKIN),grp=1,ink=0)))
    return ps
class Surf: # punkt powierzchni z boku dla (z,y)
    def __init__(s,X): s.i={sg:acc.NearestNDInterpolator(X[X[:,0]*sg>4][:,[2,1]],X[X[:,0]*sg>4]) for sg in(1,-1)}
    def __call__(s,q,sg): return s.i[sg](q)
def base(size=1024):
    if 't' not in CACHE:
        cv=H.canvas(hx(SKIN));paint(cv);neck(cv);CACHE['t']=cv.out(size);CACHE['t']=(CACHE['t'][0],deep(CACHE['t'][1].astype(np.float32),*texpos(size)));cloud=H.SK.X[::4,::4].reshape(-1,3);CACHE['s']=Surf(cloud);CACHE['h']=acc.Hair(cloud).build()
    return CACHE
def build(blink=0,aa=0,look=(-.10,-.04),hair=True,extras=True):
    C=base();P=H.pose(blink,aa);tx,bi=C['t'];ps=[Part('twarz',sc.world(P),H.N0*[1,1,-1],H.tuv(H.UVP),H.TR,Mat(tx,bias=bi,grp=1))]
    ps+=acc.eyes((sc.EYE[0],sc.EYE[1],sc.EZ+1.47-1.78-.45*blink),1.78,look,hw=1.72)
    # jama ust i zęby
    x=np.linspace(-2.2,2.2,9);yl=4.68+H.lip(x/2.35);rows=[]
    for dy,dz in((.5,0),(-.1,-.2),(-1.3*aa-.3,-.8),(-2.4*aa-.5,-1.)): rows.append(np.stack([x,yl+dy,8.75-.20*x**2+dz],1))
    n=np.tile([0,0,-1.],(36,1));ps.append(Part('jama',sc.world(np.concatenate(rows)),n,None,acc.grid(4,9),Mat(col=hx('#4a1f26'),unlit=.8,ink=0,grp=1,cast=False)))
    if aa>.1:
        r=[np.stack([x*.80,4.72+dy+0*x,8.95-.20*x**2],1) for dy in(.5,-.22)];ps.append(Part('zęby',sc.world(np.concatenate(r)),n[:18],None,acc.grid(2,9),Mat(col=hx('#e2d9c6'),unlit=.8,ink=.5,grp=11,cast=False)))
    ps.append(acc.ear(-1,6.95,skin=SKIN,scale=.92))
    if hair: ps+=C['h']
    if extras: ps+=acc.glasses(11.35,ears=(True,False))+acc.implant(1,7.3,C['s'])
    else: ps.append(acc.ear(1,6.95,skin=SKIN))
    return ps+acc.clothes()
if __name__=='__main__':
    n=sys.argv[1];t=time.time();ps=build();print('budowa',time.time()-t,{p.name:sum(len(q.T) for q in ps if q.name==p.name) for p in ps},flush=True)
    sheet([render(ps,y,size=620,ss=2) for y in(0,35,90)],3,D+f'B_obieg{n}.png',[f'B obieg {n}: przód','trzy czwarte','bok']);render(ps,float(sys.argv[2]) if len(sys.argv)>2 else 0,size=900,h=.27,target=(0,1.605,-.01)).save(D+f'B_obieg{n}_zbl.png');print(time.time()-t)
