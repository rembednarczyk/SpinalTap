"""Droga B: głowa od zera. Pole odległości -> promienie z osi walca -> regularna siatka (s,y) z rozcięciami oczu i ust."""
import paint
paint.S0,paint.S1,paint.Y0,paint.Y1,paint.PX=-.285,.285,1.46,1.77,5200
paint.CW,paint.CH=int(.57*5200),int(.31*5200)
import sys,time
from face import *
from scene import *
from strands import strands
from A import okulary
Z0=paint.Z0;RS=paint.RS
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r):
    q=p-np.array(c);r=np.array(r);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/r**2,axis=-1)+1e-12;return k0*(k0-1)/k1
def cap(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);ba=b-a;h=np.clip(((p-a)@ba)/(ba@ba),0,1);return np.linalg.norm(p-a-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
class Shape:
    def __init__(s,**k): s.k=dict(jawx=.053,chinz=-.088,**k)
    def __call__(s,p):
        q=p.copy();q[...,0]=np.sqrt(q[...,0]**2+1e-7);k=s.k
        d=ell(q,(0,1.655,.010),(.088,.099,.110))
        d=smin(d,cap(q,(0,1.60,.040),(0,1.48,.022),.052,.047),.03)           # kark
        d=smin(d,ell(q,(0,1.580,-.040),(.073,.082,.057)),.02)
        d=smin(d,ell(q,(.018,1.526,-.046),(.045,.030,.044)),.022)            # żuchwa
        d=smin(d,ell(q,(.004,1.504,-.080),(.033,.017,.022)),.028)            # broda
        d=smin(d,ell(q,(.050,1.583,-.060),(.021,.012,.020)),.014)            # kość policzkowa
        d=smin(d,ell(q,(.046,1.526,-.036),(.016,.020,.030)),.014)            # obwisłe policzki
        d=smin(d,ell(q,(0,1.539,-.080),(.028,.020,.022)),.012)               # okolica ust
        d=smax(d,-ell(q,(.041,1.600,-.118),(.024,.0145,.026)),.010)          # oczodoły
        d=smin(d,cap(q,(.010,1.624,-.088),(.058,1.627,-.066),.0085,.007),.012) # łuk brwiowy
        d=smin(d,cap(q,(0,1.622,-.095),(0,1.590,-.109),.0060,.0075),.012)    # grzbiet nosa
        d=smin(d,cap(q,(0,1.590,-.109),(0,1.5625,-.1200),.0070,.0095),.006)
        d=smin(d,ell(q,(.0100,1.5600,-.103),(.0078,.0075,.0125)),.008)       # skrzydełka
        d=smin(d,ell(q,(0,1.5385,-.0985),(.020,.0035,.006)),.005)            # wargi
        d=smin(d,ell(q,(0,1.5300,-.0975),(.016,.0042,.006)),.005)
        return d
EY=1.5985;ES=.0510;LID=.74;EH=.0222;MY=1.5345;MS=.0275
def up(u): return .0062*(np.clip(1-np.abs(u)**2.4,0,1)**.8)-.0022*u   # górna powieka, u=-1 nos, 1 skroń
def lo(u): return -.0068*(np.clip(1-np.abs(u)**2.2,0,1)**.8)-.0022*u
class Head:
    def __init__(s,shape,cols=None):
        f=np.concatenate([np.arange(0,.0270,.0031),np.linspace(ES-EH*1.0001,ES+EH*1.0001,11),np.linspace(.080,np.pi*RS,10)]);s.S=np.concatenate([-f[:0:-1],f])  # szew z tyłu
        y=np.concatenate([np.linspace(1.515,MY,7),np.linspace(MY,1.565,10)[1:],np.linspace(1.565,EY,9)[1:],np.linspace(EY,1.622,7)[1:],np.linspace(1.622,1.655,6)[1:]])
        s.Y=y;s.shape=shape;s.ie=int(np.argmin(abs(y-EY)));s.im=int(np.argmin(abs(y-MY)));s.topology();
    def topology(s):
        nc=len(s.S);ny=len(s.Y);s.lowcap=np.linspace(-88,-12,6);s.upcap=np.linspace(10,90,8);rows=[('c',a) for a in s.lowcap]+[('y',v) for v in s.Y]+[('u',a) for a in s.upcap]
        s.rows=rows;s.nl=len(s.lowcap);R=len(rows);idx=np.arange(R*nc).reshape(R,nc);s.extra=[];n=R*nc
        re=s.nl+s.ie;rm=s.nl+s.im;s.lower={}  # rozcięcie: wiersz dolny to nowe wierzchołki
        low=idx.copy();cut=[]
        for r,test in((re,lambda x:abs(abs(x)-ES)<EH),(rm,lambda x:abs(x)<MS)):
            for c in range(nc):
                if test(s.S[c]): low[r,c]=n;s.extra.append((r,c));n+=1
        T=[]
        for r in range(R-1):
            for c in range(nc-1):
                a,b=idx[r,c],idx[r,c+1];d,e=low[r+1,c],low[r+1,c+1]   # komórka pod wierszem r+1 używa wierzchołków dolnych
                T+=[[a,b,d],[b,e,d]]
        s.T=np.array(T);s.R=R;s.nc=nc;s.n=n;s.re=re;s.rm=rm;s.idx=idx;s.low=low
    def sy(s,blink=0,a=0,smirk=.0046):
        """Pozycje (s,y,elewacja) każdego wierzchołka po otwarciu oczu i ust."""
        S=np.tile(s.S,(s.R,1));Y=np.zeros((s.R,s.nc));E=np.zeros((s.R,s.nc))
        for r,(k,v) in enumerate(s.rows):
            if k=='y': Y[r]=v
            else: Y[r]=1.515 if k=='c' else 1.655;E[r]=v
        ex=[(r,c) for r,c in s.extra];S=np.append(S.ravel(),[s.S[c] for r,c in ex]);Yv=np.append(Y.ravel(),[Y[r,c] for r,c in ex]);E=np.append(E.ravel(),[0]*len(ex))
        islow=np.zeros(s.n,bool);islow[s.R*s.nc:]=True;Y=Yv.copy();as_=np.abs(S)
        u=(as_-ES)/EH;m=(np.abs(u)<1)&(E==0);U=up(u)*np.where(S<0,LID,1)*1.0;D=lo(u)
        above=(Yv>EY+1e-6)|((np.abs(Yv-EY)<1e-6)&~islow);fu=np.clip(1-(Yv-EY)/.016,0,1)**1.3;fd=np.clip(1-(EY-Yv)/.016,0,1)**1.3
        near=np.exp(-np.clip(np.abs(u)-1,0,9)**2*8)*(np.abs(u)<2)
        Y=np.where(m,np.where(above,Yv+U*fu,Yv+D*fd),Y)
        if blink:
            t=np.clip((Y-(EY+U)-.0026)/.0095,0,1);gb=1-t*t*(3-2*t);Y=np.where(m&above,Y+blink*(lo(u)-.0002-U)*gb,Y)
        um=S/MS;mm=(np.abs(um)<1)&(E==0);pr=np.clip(1-um**2,0,1)**.65;ab=(Yv>MY+1e-6)|((np.abs(Yv-MY)<1e-6)&~islow)
        gu=np.clip(1-(Yv-MY)/.02,0,1);gd=np.clip(1-(MY-Yv)/.02,0,1)
        Y=np.where(mm,np.where(ab,Y+a*.0032*pr*gu,Y),Y)
        dr=np.where(~ab|(E<0),1,0)*np.exp(-(S/.055)**4);Y=Y-a*dr*np.where(np.abs(um)<1,.0135*pr**.5+.000,0)*np.where(E<0,0,gd**.35)-a*dr*.0
        k=smirk*np.exp(-((S+.026)/.012)**2)*np.exp(-((Yv-MY)/.012)**2);Y=Y+k
        return S,Y,E
    def cast(s,S,Y,E,drop=0):
        th=S/RS;e=np.radians(E);d=np.stack([np.sin(th)*np.cos(e),np.sin(e),-np.cos(th)*np.cos(e)],-1)
        o=np.stack([0*S,Y,0*S+Z0],-1);t=np.full(len(S),.21)
        for _ in range(70): t=t-.75*s.shape(o+d*t[:,None])
        P=o+d*t[:,None]
        return P
    def mesh(s,**k):
        S,Y,E=s.sy(**k);P=s.cast(S,Y,E);a=k.get('a',0)
        if a: # żuchwa: broda w dół
            w=np.clip((MY-P[:,1])/.018,0,1)*np.clip((.0-P[:,2])/.05,0,1);P[:,1]-=a*.0095*w
        return P
def hlB(s): return np.interp(s,[0,.030,.058,.080,.100,.112,.124,.150,.165,.30],[1.700,1.703,1.712,1.700,1.672,1.640,1.618,1.600,1.555,1.545])
def uv(S,Y): return np.stack([(S-paint.S0)/(paint.S1-paint.S0),(paint.Y1-Y)/(paint.Y1-paint.Y0)],-1)
def eye_tex():
    n=512;im=Image.new('RGBA',(n,n),(214,205,194,255));d=ImageDraw.Draw(im)
    d.rectangle([0,0,n,int(n*.40)],fill=(150,130,128,255))
    r=.245;cx,cy=.5,.46
    for q,c in((1,'#2a1d17'),(.88,'#5d4431'),(.45,'#1d1412')): d.ellipse([(cx-r*q)*n,(cy-r*q)*n,(cx+r*q)*n,(cy+r*q)*n],fill=tuple(int(v*255) for v in hx(c)))
    d.chord([(cx-r*.8)*n,(cy-r*.8)*n,(cx+r*.8)*n,(cy+r*.8)*n],20,160,fill=(132,99,70,255));d.ellipse([(cx-r*.45)*n,(cy-r*.45)*n,(cx+r*.45)*n,(cy+r*.45)*n],fill=(29,20,18,255))
    d.pieslice([(cx-r)*n,(cy-r)*n,(cx+r)*n,(cy+r)*n],200,340,fill=(38,26,22,255));d.ellipse([(cx-.12)*n,(cy-.12)*n,(cx-.045)*n,(cy-.05)*n],fill=(255,255,255,255))
    return im
def mouth_tex():
    im=Image.new('RGB',(128,128),(58,20,22));d=ImageDraw.Draw(im);d.ellipse([30,72,98,150],fill=(150,72,72));d.line([64,80,64,128],fill=(120,52,54),width=3);return im
def ear(side):
    """Małżowina: siatka biegunowa, obrąbek wypukły, muszla wklęsła."""
    P=[];U=[];T=[];n=22;rings=[(0,-.004),(.28,-.0055),(.52,-.002),(.66,.003),(.80,.0015),(.93,.005),(1.03,.003),(.98,-.004),(.62,-.012)]
    for k,(r,h) in enumerate(rings):
        for i in range(n):
            t=2*np.pi*i/n;y=np.sin(t);z=np.cos(t);w=.0155*(1+.22*y);z0=z*w*r+.003*y*r;y0=y*.0335*r-.002*(1-r)
            if z<-.3 and .5<r<1.02: h2=h*.3
            else: h2=h
            P.append((h2,y0,z0));U.append((.5+z*r*.45,.5-y*r*.45))
        if k:
            for i in range(n):
                a=(k-1)*n+i;b=(k-1)*n+(i+1)%n;c=k*n+i;d=k*n+(i+1)%n;T+=[[a,b,c],[b,d,c]]
    P=np.array(P);P=P*[1.1,1.12,1.12];a=np.radians(33);x,z=P[:,0].copy(),P[:,2].copy();P[:,0]=x*np.cos(a)+z*np.sin(a);P[:,2]=-x*np.sin(a)+z*np.cos(a)
    P[:,1]+=1.594;P[:,2]+=.004;P[:,0]+=.0835;q=P[:,1]-1.594;P[:,2]+=q*.18
    P[:,0]*=side;T=np.array(T);N=normals(P,T)
    if (N[2*n:3*n,0]*side).mean()<0: T=T[:,::-1];N=-N
    im=Image.new('RGB',(512,512),tuple(int(v*255) for v in SKIN));d=ImageDraw.Draw(im);g=lambda c:tuple(int(v*255) for v in c)
    d.ellipse([150,120,330,400],fill=g(SH));d.ellipse([190,210,300,370],fill=g(SH2));d.arc([70,50,440,460],150,60,fill=g(LINE),width=9);d.arc([150,110,350,390],190,20,fill=g(LINE),width=8);im=im.filter(ImageFilter.GaussianBlur(2))
    return Part('ucho',P,N,U,T,Mat(im,(1,1,1),0,0,.0013,0))
LB=dict(eye=(ES,EY),ehw=EH,nose=1.5535,nw=.0160,mouth=(MS,MY),brow=1.6260,chin=1.490,hair=1.69,smirk=.0,lift=.0045,lids=0,hairs=2600)
def paint_head():
    c=draw(LB);t=np.linspace(-1,1,25)
    for sg in(1,-1):
        cu=lambda f,o:[(sg*(ES+EH*x),EY+f(x)+o) for x in t];kk=LID if sg<0 else 1
        c.fill(cu(up,0)+cu(lo,0)[::-1],hx('#2b1817'),1,0,False,False)
        c.stroke([(sg*(ES+EH*x),EY+up(x)*kk+.0006) for x in np.linspace(-1.02,1.12,9)],.0030,hx('#2b1817'),1,0,(.35,.45))
        c.stroke([(sg*(ES+EH*x),EY+up(min(x,1))*kk+.0052-.001*x) for x in np.linspace(-.85,1.25,7)],.0013,LINE,.85,0,(0,0))
        c.stroke([(sg*(ES+EH*x),EY+lo(x)-.0004) for x in np.linspace(-.7,1.0,7)],.0010,LINE,.9,0,(0,.2))
    # włosy jako podkład na czaszce
    S=np.linspace(-.283,.283,1200);h=hlB(np.abs(S))-.0085*np.clip((.115-np.abs(S))/.03,0,1);rng=np.random.default_rng(4)
    c.fill(np.vstack([np.stack([S,h],1),[(.284,1.769),(-.284,1.769)]]),hx('#504e55'),1,0,False,False)
    for _ in range(1500):
        s=rng.uniform(-.28,.28);y=rng.uniform(hlB(abs(s))-.004,1.76);tp=np.clip((1.69-y)/.08,0,1);k=rng.random()*.7+tp*.3
        c.stroke([(s,y),(s*1.02,y+.012),(s*1.03,y+.022)],.0016,hx('#3b393f')*(1-k)+hx('#bdbbb7')*k,.9)
    for _ in range(420): # postrzępiony kark
        s=rng.choice([-1,1])*rng.uniform(.158,.283);y=hlB(abs(s))+.004;c.stroke([(s,y),(s,y-rng.uniform(.004,.016))],.0022,hx('#504e55')*rng.uniform(.8,1.5),1,0,(1,0))
    return c
CACHE={}
def build(shape=None,blink=0,a=0,smirk=.0046,glasses=True,hair=True,tex=True):
    hd=Head(shape or Shape());P=hd.mesh(blink=blink,a=a,smirk=smirk);S,Y,E=hd.sy(smirk=0);P0=hd.mesh(smirk=0);
    Yt=np.where(E!=0,P0[:,1],Y)
    if tex and 'c' not in CACHE: CACHE['c']=paint_head().im.convert('RGBA')
    m=Mat(CACHE['c'] if tex else None,(1,1,1) if tex else SKIN,0,0,.0013);N=normals(P,hd.T);T=hd.T
    ctr=np.array([0,1.6,-.02])
    if (N*(P-ctr)).sum(1).mean()<0: T=T[:,::-1];N=-N
    ps=[Part('twarz',P,N,uv(S,Yt),T,m)]
    # gałki jako płat za powieką, brzeg powieki, wnętrze ust, zęby
    et=Mat(eye_tex(),(1,1,1),0,0,0,0)
    for sg in(-1,1):
        u=np.linspace(-1.05,1.05,9);v=np.linspace(-1,1,7);UU,VV=np.meshgrid(u,v);s_=sg*(ES+UU*EH);y_=EY-.0005+VV*.0095
        Q=hd.cast(s_.ravel(),y_.ravel(),0*s_.ravel());Q[:,2]+=.0028;Q[:,0]-=sg*.0006;T2=[]
        for i in range(6):
            for j in range(8): k=i*9+j;T2+=[[k,k+1,k+9],[k+1,k+10,k+9]] if sg<0 else [[k,k+9,k+1],[k+1,k+9,k+10]]
        ps.append(Part('oko',Q,np.tile([0,.1,-1.],(63,1)),np.stack([.5+(UU.ravel()*sg*.5*EH*2-LOOK)/.040,.5-VV.ravel()*.5*.019/.040*1.0],1),T2,et))
    s_=np.linspace(-MS*1.25,MS*1.25,11);sk=smirk*np.exp(-((s_+.026)/.012)**2);rows=[]
    for y_ in(MY+.010,MY+.0035,MY-.006,MY-.015-a*.012): rows.append(hd.cast(s_,0*s_+y_+sk,0*s_)+[0,0,.0125])
    Q=np.concatenate(rows);T2=[];[T2.extend([[i*11+j,i*11+j+1,i*11+11+j],[i*11+j+1,i*11+12+j,i*11+11+j]]) for i in range(3) for j in range(10)]
    ps.append(Part('jama ust',Q,np.tile([0,.1,-1.],(44,1)),np.stack([np.tile(np.linspace(0,1,11),4),np.repeat([0,.27,.6,1.],11)],1),T2,Mat(mouth_tex(),(1,1,1),0,0,0,0)))
    if a>.05:
        r=[hd.cast(s_*.66,0*s_+y_+sk*.35,0*s_)+[0,0,.0085] for y_ in(MY+.008,MY+.0002)];ps.append(Part('zeby',np.concatenate(r),np.tile([0,.1,-1.],(22,1)),np.zeros((22,2)),[t for j in range(10) for t in([j,j+1,j+11],[j+1,j+12,j+11])],Mat(None,(.86,.82,.74),0,0,0,0)))
    if hair:
        if 'h' not in CACHE: CACHE['h']=strands(P0,ps[0].T,hlB,n=66,lift=.0075,seg=7)
        ps.append(CACHE['h'])
    ps+=[ear(-1),ear(1)]
    ps+=[p for p in ganger(skin='#cf9f7e') if 'Tops' in p.name or ('Body_00_SKIN' in p.name and len(p.T)!=228)]
    if glasses: ps+=okulary(ey=1.5885,ex=.0395,z=-.1205,hh=.0195)
    return ps
LOOK=0.0
if __name__=='__main__':
    n=sys.argv[1];t0=time.time();ps=build(**(dict(hair=False,glasses=False,tex=False) if n=='1' else {}));t1=time.time()
    sheet([render(ps,y,size=480) for y in(0,35,90)],3,D+f'B_obieg{n}.png',[f'B obieg {n}','','']);print('budowa',t1-t0,'render',time.time()-t1,[(p.name,len(p.T)) for p in ps][:8])
    render(ps,0,size=900,h=.24,target=(0,1.59,-.02)).save(D+f'B_obieg{n}_zbl.png')
