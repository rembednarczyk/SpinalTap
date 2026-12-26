"""Seki „Blisko dziś” dopracowana: ta sama siatka co po/v1.vrm, nowe płaskie tekstury, normalne twarzy, porty i 10 materiałów. python3 -I glowa.py"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import time,pickle
from vrmio import *
from maluj import *
from gbr import hx
from dziury import wytnij
from scipy.spatial import cKDTree
HB=os.path.dirname(os.path.abspath(__file__))+'/';SRC1=HB+'../po/v1.vrm';t0=time.time()
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
g=lambda x,y,cx,cy,rx,ry:np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)
# paleta: płaskie tony
S0,S1,S2,SP,SN,SK='#f8e1d0','#edc6b1','#dfa995','#efccb8','#e3b39d','#f3d2be';INK='#4a211f';LN='#965a4c';LASH='#45161c';BROW='#141827'
LU,LL,LGL='#c4746a','#dd9488','#fbe6da'
HAIR=dict(h0='#141d30',h1='#0b111d',h2='#1a2640',h3='#2f4263')
G=2.2 # gra dekoduje sRGB i nie koduje z powrotem: mocne kolory z mnożnikiem materiału zapisujemy z odwrotną potęgą
def do_gry(rgb): return (np.clip(rgb/255.,0,1)**(1/G)*255)
def podnies(c): b=hx(S0)*255;return hx(SG)*255*np.clip(c/b,1e-4,1.2)**POT # ton cienia i ust w grze: słabsza potęga, bo gra i tak ściemnia półtony
POT,JW=.66,.80;SG='#f4d3c3' # odcień bazy w grze: jaśniejszy wypala się w słońcu do bieli
rgb=lambda a:Image.fromarray(np.clip(a+.5,0,255).astype(np.uint8))
def warstwa(kol,a): return Image.fromarray(np.dstack([np.clip(kol+.5,0,255),np.clip(a*255+.5,0,255)]).astype(np.uint8))
def szwy(C): _,k=np.unique(C.round(3),axis=0,return_inverse=True);return k.ravel()
def normalne(C,T,v,q):
    """Normalne twarzy: wygładzona siatka + miękka bryła z kością policzkową, zagłębieniem i spodem żuchwy. Położenia bez zmian."""
    k=szwy(C);m=k.max()+1;n=np.zeros((m,3));fn=np.cross(C[T[:,1]]-C[T[:,0]],C[T[:,2]]-C[T[:,0]])
    for i in range(3): np.add.at(n,k[T[:,i]],fn)
    no=v.A[q[0]['attributes']['NORMAL']].astype(float)*[1,1,-1];used=np.unique(T);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    if (n[k[used]]*no[used]).sum(1).mean()<0:n=-n
    E=np.concatenate([k[T[:,[0,1]]],k[T[:,[1,2]]],k[T[:,[2,0]]]]);E=np.concatenate([E,E[:,::-1]])
    for _ in range(10): a=n*1.2;np.add.at(a,E[:,0],n[E[:,1]]*.5);n=a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-9)
    n=n[k];x,y,z=C.T;a=np.abs(x);s=np.sign(x)
    el=np.stack([x/6.2**2,(y-142.5)/9.5**2,(z+.5)/8.6**2],1);el/=np.linalg.norm(el,axis=1,keepdims=True)
    w=(ss(-1,4,z)*ss(134.6,137.0,y))[:,None]*.75;n=n*(1-w)+el*w
    # wirtualny relief (cm): gradient wysokości odejmowany od normalnej
    def grad(cx,cy,rx,ry,h): e=h*g(a,y,cx,cy,rx,ry);return np.stack([-2*(a-cx)/rx**2*e*s,-2*(y-cy)/ry**2*e,0*e],1)
    R=grad(5.4,142.9,2.8,1.9,.55)+grad(4.7,139.3,2.4,1.9,-.42)
    n=n-R*ss(1,5,z)[:,None];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;f=np.zeros((m,3));f[k]=n
    for _ in range(4): b=f*1.;np.add.at(b,E[:,0],f[E[:,1]]*.4);f=b/(np.linalg.norm(b,axis=1,keepdims=True)+1e-9)
    n=f[k];return n*[1,1,-1]
def twarz(Q,Nn,U,Tf,Te,yb,stara,n=1792):
    """Twarz i uszy na płasko."""
    M=mapa(np.asarray(Q,np.float32),(Nn*[1,1,-1]).astype(np.float32),U,Tf,n);ok=np.isfinite(M[...,0]);col=np.tile((hx(S0)*255).astype(np.float32),(n,n,1));R=Rys()
    # kość policzkowa: jeden ton, ostra krawędź, po obu stronach tak samo
    RK=Rys();RK.fill(KOSC,SK,True,True,klin);col=RK.na(col,M,-1.2)
    # powieka: pas między rzęsami a fałdem, kreska fałdu
    R.fill([(2.55,145.75),(3.1,146.42),(3.9,146.78),(4.7,146.80),(5.6,146.42),(6.35,145.75),(5.6,145.6),(4.4,145.6),(3.2,145.6)],SP,True)
    R.stroke([(3.55,143.93),(4.05,143.80),(4.50,143.82)],.055,'#e0a98f',(0,0),True) # krótki cień pod dolną powieką
    R.stroke([(2.75,146.28),(3.2,146.58),(3.95,146.86),(4.75,146.88),(5.7,146.50),(6.5,145.92)],.068,LN,(.0,.2),True,.6)
    # nos wariantu 1: ten sam płat po stronie cienia i kreska grzbietu, ton jaśniejszy, bez różu
    R.fill([(.12,142.3),(.45,142.0),(.75,141.4),(.85,140.95),(.40,140.6),(0,140.55),(.08,141.2)],SN);R.stroke([(.11,143.1),(.10,142.3),(.07,141.7)],.055,SN,(0,.6))
    R.stroke([(-.45,140.62),(0,140.48),(.45,140.62)],.07,INK);R.ell((.55,140.85),(.18,.065),INK,-12,True)
    # usta: dwa tony, kreska, cień pod wargą
    R.fill([(-1.58,yb+.0),(-1.0,yb+.27),(-.36,yb+.47),(0,yb+.37),(.36,yb+.47),(1.0,yb+.27),(1.58,yb+.0),(.9,yb-.12),(-.9,yb-.12)],LU)
    R.fill([(-1.42,yb-.05),(-.6,yb-.03),(0,yb-.03),(.6,yb-.03),(1.42,yb-.05),(.95,yb-.42),(.35,yb-.62),(-.35,yb-.62),(-.95,yb-.42)],LL)
    R.fill([(-.62,yb-.25),(-.18,yb-.24),(-.14,yb-.33),(-.52,yb-.36)],LGL)
    R.stroke([(-1.62,yb+.02),(-.8,yb+.03),(0,yb-.02),(.8,yb+.03),(1.62,yb+.02)],.10,INK,(.4,.4))
    R.fill([(-.62,yb-.86),(0,yb-.82),(.62,yb-.86),(.32,yb-1.04),(-.32,yb-1.04)],S1)
    col=R.na(col,M)
    # spód żuchwy
    yj=np.interp(M[...,2],[-3,0,3,6,8],[139.6,137.6,136.0,135.15,134.9]);jaw=ok&(M[...,1]<yj);jaw=ostro(np.where(ok,jaw,0),3)[...,None];col=col*(1-jaw)+hx(S2)*255*jaw
    # uszy: stara rzeźba ucha w trzech tonach
    te=mapa(np.asarray(Q,np.float32),(Nn).astype(np.float32),U,Te,n);oe=np.isfinite(te[...,0]);L=np.asarray(stara.resize((n,n),Image.LANCZOS).convert('L'),np.float32)
    e=progi(L,(178,212),(hx(S2)*255,hx(S1)*255,hx(S0)*255),5);col[oe]=e[oe];return rozlej(col,ok|oe),M
def usta(im,n=240):
    """Wnętrze ust: płaskie zęby, język i dwa tony ciemnego tła."""
    a=np.asarray(im.convert('RGB').resize((n*2,n*2),Image.BOX),np.float32);r,gg=a[...,0],a[...,1];o=np.tile(hx('#5a1a22')*255,(n*2,n*2,1)).astype(np.float32);h=n
    yy=np.arange(n*2)[:,None];o[(yy>n*1.62).ravel()]=hx('#75272c')*255
    t=np.zeros((n*2,n*2),bool);t[:h,:h]=1;o[t]=hx('#efe7da')*255;q=np.zeros_like(t);q[:h,h:]=1;o[q]=hx('#5a1a22')*255;z=q&(nd.gaussian_filter(r,3)>176)&(np.arange(2*n)[None]<n*1.62);o[z]=hx('#b65356')*255;return np.asarray(rgb(o).resize((n,n),Image.BOX),np.float32)
def cialo(im,n=2048):
    """Skóra ciała w kolorze twarzy: płaska baza, ciemniejsze tylko prawdziwe kreski i zakamarki dłoni; pończochy i bielizna spłaszczone."""
    a=np.asarray(im.convert('RGB').resize((n,n),Image.LANCZOS),np.float32);al=np.asarray(im.getchannel('A').resize((n,n),Image.LANCZOS),np.float32)/255;al=ostro(al,1.)
    r,gg,b=a[...,0],a[...,1],a[...,2];L=a.mean(-1);dark=nd.binary_opening(L<110,iterations=3);cold=nd.binary_closing((b>r-4)&(L>150),iterations=2)
    d=L-nd.gaussian_filter(L,22);o=np.tile(hx(S0)*255,(n,n,1)).astype(np.float32)
    k1=ostro(d<-7,1.6)[...,None];o=o*(1-k1)+hx(S1)*255*k1;k2=ostro(d<-24,1.2)[...,None];o=o*(1-k2)+hx(S2)*255*k2
    kd=ostro(dark,1.5)[...,None];o=o*(1-kd)+hx('#352c2e')*255*kd;kc=ostro(cold,1.5)[...,None];o=o*(1-kc)+hx('#dfe3ec')*255*kc
    # szyja: ostry płat cienia pod żuchwą (wyspa szyi u góry środka)
    return o,al
def wlosy(W=512,H=1024,seed=4):
    """Pasma wzdłuż v: płaska baza, ciemne szerokie pasma, jaśniejszy łagodny pas, ciemny koniec o zębatym brzegu."""
    k=2;C=lambda s:tuple(int(v*255) for v in hx(s));im=Image.new('RGB',(W*k,H*k),C(HAIR['h0']));d=ImageDraw.Draw(im);r=np.random.default_rng(seed)
    def lock(x,y,l,w,c): t=np.linspace(0,1,15);h=np.sin(np.pi*t**.8);d.polygon([((x+w*h[i]/2)*W*k,(y+l*t[i])*H*k) for i in range(15)]+[((x-w*h[i]/2)*W*k,(y+l*t[i])*H*k) for i in range(14,-1,-1)],fill=c)
    for x in(.10,.33,.55,.77,.93): lock(x+r.uniform(-.03,.03),r.uniform(.12,.22),r.uniform(.45,.6),r.uniform(.05,.09),C(HAIR['h2']))
    for x in(.02,.21,.44,.66,.86,.99): lock(x+r.uniform(-.02,.02),r.uniform(.05,.25),r.uniform(.6,.8),r.uniform(.03,.06),C(HAIR['h1']))
    def zab(y0,amp,gora):
        x=-.02;p=[]
        while x<1.02: w=r.uniform(.05,.11);p+=[(x,y0),(x+w*.5,y0+amp*r.uniform(.5,1.))];x+=w
        p+=[(x,y0)];e=0 if gora else 1;d.polygon([(a*W*k,b*H*k) for a,b in p+[(1.1,e),(-.1,e)]],fill=C(HAIR['h1']))
    zab(.045,.05,True);zab(.90,-.06,False);return np.asarray(im.resize((W,H),Image.BOX),np.float32)
def porty_szew(v):
    """Dwa niesymetryczne gniazda i szew za ucho jako geometria ciała; kolory z pól 12 px w pustym miejscu tekstury skóry."""
    J=v.J;A=[];VP=[];VJ=[];VW=[]
    for m in J['meshes'][:2]:
        for q in m['primitives']:
            if 'SKIN' not in J['materials'][q['material']]['name']: continue
            a=q['attributes'];T=v.A[q['indices']].reshape(-1,3);P=v.A[a['POSITION']].astype(float);k=T[(P[T][:,:,1]>1.32).all(1)&(np.abs(P[T][:,:,0])<.12).all(1)];b=np.array([[1,0,0],[0,1,0],[0,0,1],[1/3]*3,[.5,.5,0],[0,.5,.5],[.5,0,.5],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]);A.append(np.einsum('kj,nji->nki',b,P[k]).reshape(-1,3));u=np.unique(k);VP.append(P[u]);VJ.append(v.A[a['JOINTS_0']][u]);VW.append(v.A[a['WEIGHTS_0']][u])
    A=np.concatenate(A);kd=cKDTree(np.concatenate(VP));VJ=np.concatenate(VJ);VW=np.concatenate(VW)
    def surf(x,y):
        d=np.hypot(A[:,0]-x,A[:,1]-y)+(A[:,2]<.015)*9;i=np.argsort(d)[:12];return float(np.average(A[i,2],weights=1/(d[i]+1e-4)))
    R=[]
    def lathe(c,n,prof,col,k=20):
        n=n/np.linalg.norm(n);u=np.cross([0,1,0],n);u/=np.linalg.norm(u);w=np.cross(n,u);t=np.linspace(0,2*np.pi,k,endpoint=False);o=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w
        for (r0,h0),(r1,h1) in zip(prof[:-1],prof[1:]):
            P=np.concatenate([c+n*h0+o*r0,c+n*h1+o*r1]);T=np.array([x for j in range(k) for x in((j,(j+1)%k,j+k),((j+1)%k,(j+1)%k+k,j+k))]);dn=np.array([h1-h0,r0-r1]);dn=dn/(np.linalg.norm(dn)+1e-12);nn=np.concatenate([o*dn[0]+n*dn[1]]*2);R.append((P,nn,T,col))
    PO=[]
    for x,y,r in((-.0145,1.3765,.0083),(.0185,1.3665,.0070)):
        z=surf(x,y);sl=(surf(x,y+.008)-surf(x,y-.008))/.016;sx=(surf(x+.008,y)-surf(x-.008,y))/.016;n=np.array([-sx,-sl,1.]);n/=np.linalg.norm(n);c=np.array([x,y,z]);PO.append((x,y,z))
        lathe(c,n,[(r*1.24,-.0008),(r*1.20,.0004),(r*1.0,.0004)],3);lathe(c,n,[(r,-.001),(r,.0017),(r*.90,.0022),(r*.68,.0022),(r*.60,.0006)],0);lathe(c,n,[(r*.62,.0007),(0,.0006)],1);lathe(c,n,[(r*.28,.0006),(r*.26,.0020),(0,.0020)],2)
    from scipy.ndimage import gaussian_filter1d as gf
    g_=[(-.023,1.3755),(-.034,1.3775),(-.045,1.3835),(-.055,1.3910),(-.063,1.4040),(-.069,1.4200)];az=[(-.023,.050),(-.036,.045),(-.050,.036),(-.060,.024),(-.068,.012),(-.071,.000)]
    q=np.stack([smooth([(y,y) for _,y in g_],8)[:,0]]*1,1);xz=smooth(az,8);ax=np.array([0,.005]);S=[]
    for (x,z),y in zip(xz,q[:,0]):
        d=np.array([x,z])-ax;d/=np.linalg.norm(d);r=A[:,[0,2]]-ax;l=r@d;m=(np.abs(A[:,1]-y)<.006)&(np.abs(r[:,0]*d[1]-r[:,1]*d[0])<.007)&(l>0);p=ax+d*(np.percentile(l[m],88) if m.any() else np.linalg.norm(np.array([x,z])-ax));S.append((p[0],y,p[1]))
    S=gf(np.array(S),2,axis=0,mode='nearest');out=S-np.array([0,0,.005]);out[:,1]=0;out/=np.linalg.norm(out,axis=1,keepdims=True)
    def tube(p,r,k=5):
        p=np.array(p);t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);V=[]
        for c,d in zip(p,t): u=np.cross(d,[.1,1,.2]);u/=np.linalg.norm(u);w=np.cross(d,u);b=np.linspace(0,2*np.pi,k,endpoint=False)[:,None];V.append(c+r*(np.cos(b)*u+np.sin(b)*w))
        V=np.concatenate(V);T=np.array([x for i in range(len(p)-1) for j in range(k) for x in((i*k+j,i*k+(j+1)%k,i*k+j+k),(i*k+(j+1)%k,i*k+(j+1)%k+k,i*k+j+k))]);N=V-np.repeat(p,k,0);N/=np.linalg.norm(N,axis=1,keepdims=True);R.append((V,N,T,4))
    tube(S+out*.0004,.0009)
    for i in range(3,len(S)-2,5): d=S[i+1]-S[i-1];w=np.cross(d/np.linalg.norm(d),out[i]);tube([S[i]-w*.0034+out[i]*.0004,S[i]+out[i]*.0008,S[i]+w*.0034+out[i]*.0004],.0006)
    P=[];N=[];T=[];C=[];o=0;q0=[q for q in J['meshes'][1]['primitives'] if 'SKIN' in J['materials'][q['material']]['name']][0]
    a=q0['attributes'];TT=v.A[q0['indices']].reshape(-1,3);PB=v.A[a['POSITION']].astype(float);zn=np.sign(np.median((np.cross(PB[TT[:,1]]-PB[TT[:,0]],PB[TT[:,2]]-PB[TT[:,0]])*v.A[a['NORMAL']][TT].mean(1)).sum(1)))
    for p,n,t,c in R:
        f=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);s=(f*n[t].mean(1)).sum(1)*zn<0;t=t.copy();t[s]=t[s][:,::-1];P.append(p);N.append(n);T.append(t+o);C+= [c]*len(p);o+=len(p)
    P=np.concatenate(P);N=np.concatenate(N);T=np.concatenate(T);C=np.array(C);i=kd.query(P)[1]
    return P,N,T,C,VJ[i],VW[i],PO,S
POLA=[(500+i*28,1300) for i in range(5)];KP=['#b9c0c4','#0c1016','#d98a3a','#a4574c','#5a2a2c'] # pola kolorów portów w teksturze skóry 2048
def teczowka(a):
    """Tęczówka w układzie z dzisiejszego modelu, z płaskich pól: obwódka, granat, błękitny łuk, źrenica, czerwony i pomarańczowy klin."""
    k=4;h,w=a.shape[:2];im=Image.new('RGB',(w*k,h*k),'#140d13');d=ImageDraw.Draw(im)
    for mir in(0,1):
        X=lambda p:[((((120+x/2.679) if not mir else 1024-120-x/2.679))*k,(100+y/2.5)*k) for x,y in p];pg=lambda pts,c:d.polygon(X(smooth(np.array(pts,float),10,True)),fill=c);t=np.linspace(0,2*np.pi,80);el=lambda cx,cy,rx,ry,c:d.polygon(X(np.stack([cx+rx*np.cos(t),cy+ry*np.sin(t)],1)),fill=c)
        el(366,388,276,292,'#37344f');pg([(92,330),(120,225),(215,140),(330,97),(450,92),(400,108),(285,142),(180,212),(120,330)],'#30279a')
        pg([(140,565),(240,500),(340,478),(480,482),(565,540),(612,580),(520,662),(400,690),(250,660)],'#c02e0e');pg([(255,600),(310,520),(380,495),(455,518),(508,590),(488,655),(400,686),(292,678)],'#ff7420');pg([(318,612),(385,575),(450,612),(430,662),(385,672),(335,664)],'#ff9742')
        el(385,378,94,118,'#1b1317')
    return np.asarray(im.resize((w,h),Image.BOX),np.float32),ostro(a[...,3]/255,1.2)
def domknij(v,q,Q,tr):
    """Mrugnięcie: w wariancie 1 górna powieka nie dochodziła do dolnej i przez szparę było widać tęczówkę. Dosuwa powiekę, kreskę i rzęsy, a gałkę chowa w głąb."""
    t=q[0]['targets'][0]['POSITION'];D=v.A[t].astype(float)*[100,100,-100];B=Q+D;T=tr(7);E=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);k=szwy(Q);_,i,c=np.unique(np.sort(k[E],1),axis=0,return_index=True,return_counts=True);b=np.unique(E[i[c==1]]);a=np.abs(Q);b=b[(a[b,0]>1.5)&(a[b,0]<7)&(Q[b,1]>143)&(Q[b,1]<147.5)&(Q[b,2]>4)&(Q[b,0]>0)]
    xs=np.linspace(2.88,5.97,40);up=b[Q[b,1]>145.2];lo=b[Q[b,1]<=145.2];f=lambda j:np.interp(xs,*zip(*sorted((float(x),float(y)) for x,y in B[j][:,:2])));gap=f(up)-f(lo);print('szpara przy mrugnięciu, cm: największa',round(float(gap.max()),3))
    sk=np.unique(T);el=np.unique(np.concatenate([tr(2),tr(3)]));w=np.zeros(len(Q));y0=np.interp(a[:,0],[2.87,3.07,3.64,4.3,4.95,5.59,5.99],[145.21,145.53,145.89,145.99,145.88,145.59,145.36]);d=Q[:,1]-y0
    side=np.interp(a[:,0],[2.3,2.9,5.95,6.8],[0,1,1,0]);w[sk]=np.where(d[sk]>-.12,1-ss(.05,1.1,d[sk]),0);w[el]=np.where(d[el]>-.35,1-ss(.5,1.6,d[el]),0);g_=np.interp(a[:,0],xs,np.clip(gap,0,None)+.05);D[:,1]-=w*side*g_
    e=np.unique(np.concatenate([tr(1),tr(5)]));D[e,2]-=.8;v.A[t]=(D/[100,100,-100]).astype(np.float32);v.J['accessors'][t].update(min=v.A[t].min(0).tolist(),max=v.A[t].max(0).tolist())
def buduj(out=HB+'seki-glowa_po'):
    v=V(SRC1);J=v.J;q=J['meshes'][0]['primitives'];ip=q[0]['attributes'];Q=v.A[ip['POSITION']].astype(float)*[100,100,-100];Q0=v.A[ip['POSITION']].copy();U=v.A[ip['TEXCOORD_0']].astype(float).copy();U0=U.copy();tr=lambda i:v.A[q[i]['indices']].reshape(-1,3).astype(int);ov={}
    Tf,Te=tr(7),tr(8)
    no=v.A[ip['NORMAL']].astype(float).copy();nn=normalne(Q,Tf,v,q);u=np.unique(Tf);no[u]=nn[u];v.A[ip['NORMAL']]=no.astype(np.float32)
    # linia ust z siatki
    mv=Q[u][(np.abs(Q[u][:,0])<.1)&(Q[u][:,2]>8)&(Q[u][:,1]>137)&(Q[u][:,1]<139.6)];ym=np.unique(Q[np.unique(tr(7))][:,1].round(3));C0=V(SRC).A[ip['POSITION']][u]*[100,100,-100];lip=(np.abs(C0[:,1]-138.67)<.06)&(np.abs(C0[:,0])<.1)&(C0[:,2]>8);yb=float(Q[u][lip][:,1].mean());print('linia ust y',round(yb,3))
    domknij(v,q,Q,tr)
    # usta „u”: 70 % dawnego ruchu, bez szpica górnej wargi
    ti=q[0]['targets'][3]['POSITION'];v.A[ti]=(v.A[ti]*MUU).astype(np.float32);J['accessors'][ti].update(min=v.A[ti].min(0).tolist(),max=v.A[ti].max(0).tolist())
    n=2048;kf=1792;st=v.img(v.tex(q[7]['material']))
    tw,M=twarz(Q,no,U0,Tf,Te,yb,st,kf);at=np.tile((hx(S0)*255).astype(np.float32),(n,n,1));at[:kf,:kf]=tw;at[:256,kf:]=hx('#5a1a22')*255;us=usta(v.img(v.tex(q[0]['material'])));at[8:248,kf+8:kf+248]=us
    U[np.unique(np.r_[Tf.ravel(),Te.ravel()])]*=kf/n;um=np.unique(tr(0));U[um]=(U0[um]*240+[kf+8,8])/n
    fm=v.mat('Face_00_SKIN');v.setimg(v.tex(fm),rgb(podnies(at)));bi=np.full((n,n),128,np.uint8);bi[:256,kf:]=235;ov['Face_00_SKIN']=dict(tex=np.dstack([at.clip(0,255),np.full((n,n),255)]).astype(np.uint8),bias=bi)
    # białko, tęczówka z błyskiem
    wm=v.mat('EyeWhite');a=np.asarray(v.img(v.tex(wm)).convert('L'),np.float32);bia=progi(a,(226,),(hx('#cfc2c6')*255,hx('#f6f1ea')*255),5);v.setimg(v.tex(wm),rgb(do_gry(bia*.90)).convert('RGB'));ov['EyeWhite']=dict(tex=np.asarray(rgb(bia).convert('RGBA')))
    im=v.mat('EyeIris');a=np.asarray(v.img(v.tex(im)),np.float32);h=np.asarray(v.img(v.tex(v.mat('EyeHighlight'))),np.float32);kol,al=teczowka(a);ha=h[...,3]/255;hb=h[...,:3].min(-1)*ha
    z=ostro(ha,1.2,.45)[...,None];b=ostro(hb/255,1.,.62)[...,None];kol=kol*(1-z)+hx('#d9d46a')*255*z;kol=kol*(1-b)+hx('#fffdf2')*255*b;ta=warstwa(kol,al);ora=ostro((kol[...,0]>kol[...,2]+60)*1.,1.)[...,None];v.setimg(v.tex(im),warstwa(do_gry(kol*(1-ora*.22)*OCZY),al));ov['EyeIris']=dict(tex=np.asarray(ta))
    # kreska powieki, rzęsy i brew: jeden atlas z przezroczystością
    m=1024;S2_=2;AK=np.zeros((m*S2_,m*S2_),np.float32);KC=np.zeros((m*S2_,m*S2_,3),np.float32);KC[:]=hx(LASH)*255;r=m*S2_//4
    for j,(pi,mn) in enumerate(((2,'Eyeline'),(3,'Eyelash'),(4,'Brow'))):
        z=np.asarray(v.img(v.tex(q[pi]['material'])).getchannel('A').resize((m*S2_,r-32),Image.LANCZOS),np.float32)/255;uu=np.unique(tr(pi));U[uu]=np.stack([U0[uu][:,0],(j*r+16+U0[uu][:,1]*(r-32))/(m*S2_)],1)
    MB=mapa(np.asarray(Q,np.float32),np.zeros_like(Q,np.float32),U,np.concatenate([tr(2),tr(3),tr(4)]),m*S2_)
    def pole(polys,a,b): R=Rys();[R.fill(p,'#ffffff',True,False) for p in polys];o=np.zeros(MB.shape[:2]+(3,),np.float32);AK[a*r:b*r]=(R.na(o,MB)[...,0]/255)[a*r:b*r]
    pole(POW,0,1);pole(RZ,1,2);pole([BRP],2,3);KC[2*r:]=hx(BROW)*255
    pas=lambda kol:rgb(np.dstack([kol,AK*255])).resize((m,m),Image.BOX)
    lm=v.mat('FaceEyeline');v.setimg(v.tex(lm),pas(do_gry(KC)));ov['FaceEyeline']=dict(tex=np.asarray(pas(KC)))
    J['materials'][lm]['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1]
    v.A[ip['TEXCOORD_0']]=U.astype(np.float32)
    keep=[(np.concatenate([tr(7),tr(8),tr(0)]),fm),(tr(1),wm),(tr(5),im),(np.concatenate([tr(2),tr(3),tr(4)]),lm)];tg=q[0]['targets'];ex=q[0].get('extras')
    J['meshes'][0]['primitives']=[dict(attributes=dict(ip),indices=v.add(np.ascontiguousarray(T,np.uint32).ravel(),'SCALAR'),material=mi,mode=4,targets=[dict(t) for t in tg],extras=ex) for T,mi in keep]
    # włosy, czepiec i spinka: jeden atlas
    hm=v.mat('HAIR_01');cm=v.mat('HairBack');sm_=v.mat('HAIR_02');B=J['meshes'][1]['primitives'];hb_=[p for p in B if p['material']==cm][0];HT=np.zeros((1024,1024,4),np.float32);HT[...,3]=255;HT[...,:3]=hx(HAIR['h0'])*255;HT[:,:512,:3]=wlosy()
    z=v.img(v.tex(cm)).resize((512,512),Image.LANCZOS);L=np.asarray(z.convert('L'),np.float32);HT[:512,512:,:3]=progi(L,(150,205),[hx(HAIR[k])*255 for k in('h1','h0','h2')],2.5);HT[:512,512:,3]=ostro(np.asarray(z.getchannel('A'),np.float32)/255,1.2)*255
    L=np.asarray(v.img(v.tex(sm_)).resize((512,512),Image.BOX).convert('L'),np.float32);HT[512:,512:,:3]=progi(L,(85,125),[hx(c)*255 for c in('#a81a10','#d9411a','#f08434')],3)
    HG=HT.copy();HG[...,:3]=do_gry(HT[...,:3]*np.where((np.arange(1024)[:,None]>=512)&(np.arange(1024)[None]>=512),1.,JW)[...,None]);v.setimg(v.tex(hm),Image.fromarray(HG.round().astype(np.uint8)));ov['HAIR']=dict(tex=HT.round().astype(np.uint8),ink=.8);J['materials'][hm]['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1]
    HP=J['meshes'][2]['primitives'];ai=HP[0]['attributes'];uh=v.A[ai['TEXCOORD_0']].astype(float).copy();uz=uh.copy();i2=np.unique(np.concatenate([v.A[p['indices']].ravel() for p in HP if p['material']==sm_]));i1=np.unique(np.concatenate([v.A[p['indices']].ravel() for p in HP if p['material']!=sm_]));print('wspólne wierzchołki spinki i włosów',len(np.intersect1d(i1,i2)));e=lambda w,n:np.clip(w,1.5/n,1-1.5/n);uh[i1]=e(uz[i1],512)*[.5,1];uh[i2]=e(uz[i2],512)*.5+.5;v.A[ai['TEXCOORD_0']]=uh.astype(np.float32)
    HP[:]=[dict(HP[0],attributes=dict(ai),indices=v.add(np.concatenate([v.A[p['indices']].ravel() for p in HP]).astype(np.uint32),'SCALAR'),material=hm)]
    # ciało: porty dołożone do wspólnych tablic, czepiec w atlasie włosów
    ab=hb_['attributes'];ub=v.A[ab['TEXCOORD_0']].astype(float).copy();ih=np.unique(v.A[hb_['indices']]);oth=np.unique(np.concatenate([v.A[p['indices']].ravel() for p in B if p is not hb_]));print('wspólne wierzchołki czepca',len(np.intersect1d(ih,oth)));Tk=v.A[hb_['indices']].reshape(-1,3).astype(int);MK=mapa((v.A[ab['POSITION']]*[100,100,-100]).astype(np.float32),v.A[ab['NORMAL']],ub,Tk,512);yk=139.95+.06*np.sin(MK[...,0]*7.);gol=np.isfinite(MK[...,0])&(MK[...,1]<yk)&(MK[...,2]<-1.);gol=nd.binary_dilation(gol,iterations=2)&~(np.isfinite(MK[...,0])&~gol);HT[:512,512:,3]*=~gol;ub[ih]=ub[ih]*.5+[.5,0];HG[...,3]=HT[...,3];v.setimg(v.tex(hm),Image.fromarray(HG.round().astype(np.uint8)));ov['HAIR']['tex']=HT.round().astype(np.uint8)
    bm=v.mat('Body_00_SKIN');co,al=cialo(v.img(v.tex(bm)));PB=v.A[ab['POSITION']].astype(float)*[100,100,-100];Tb=np.concatenate([v.A[p['indices']].reshape(-1,3) for p in B if p['material']==bm]).astype(int);Tn=Tb[(PB[Tb][:,:,1]>128).all(1)&(np.abs(PB[Tb][:,:,0])<7).all(1)];MN=mapa(PB.astype(np.float32),(v.A[ab['NORMAL']]*[1,1,-1]).astype(np.float32),ub,Tn,2048)
    ok=np.isfinite(MN[...,0]);x,y,zz=MN[...,0],MN[...,1],MN[...,2];lin=133.55+.075*x**2-.02*np.abs(x);c=ostro(np.where(ok&(y>lin)&(zz>-3.2),1.,0),1.5)[...,None]*ok[...,None];co=co*(1-c)+hx(S2)*255*c
    for (px,py),c in zip(POLA,KP): co[py-14:py+14,px-14:px+14]=hx(c)*255;al[py-14:py+14,px-14:px+14]=1
    kark=ok&(y>128)&(zz<-2.0);kark=ostro(kark*1.,2.)[...,None];kp=np.zeros(co.shape[:2],bool)
    for (px,py) in POLA: kp[py-14:py+14,px-14:px+14]=1
    gr=podnies(co)*(1-kark*(1-KARK));v.setimg(v.tex(bm),warstwa(gr,al));ov['Body_00_SKIN']=dict(tex=np.asarray(warstwa(co,al)))
    P,N,T,C,JP,WP,PO,S=porty_szew(v);o=len(PB);uvp=(np.array(POLA)[C]+0.)/2048
    f=lambda k,x,t:v.add(np.ascontiguousarray(np.concatenate([v.A[ab[k]] if k!='TEXCOORD_0' else ub,x]),t),{'POSITION':'VEC3','NORMAL':'VEC3','TEXCOORD_0':'VEC2'}.get(k,'VEC4'));na=dict(POSITION=f('POSITION',P,np.float32),NORMAL=f('NORMAL',N,np.float32),TEXCOORD_0=f('TEXCOORD_0',uvp,np.float32),JOINTS_0=f('JOINTS_0',JP,np.uint16),WEIGHTS_0=f('WEIGHTS_0',WP,np.float32))
    # czepiec do siatki włosów: jedna siatka w grze, a podmiana ubrania (meshes[1]) go nie gubi
    assert J['skins'][1]['joints']==J['skins'][2]['joints'] and np.allclose(v.A[J['skins'][1]['inverseBindMatrices']],v.A[J['skins'][2]['inverseBindMatrices']],atol=1e-5)
    B.remove(hb_);hp=HP[0];oh=len(v.A[ai['POSITION']]);r_=np.zeros(len(PB),int);r_[ih]=np.arange(len(ih))
    for k,t,ty in(('POSITION',np.float32,'VEC3'),('NORMAL',np.float32,'VEC3'),('TEXCOORD_0',np.float32,'VEC2'),('JOINTS_0',np.uint16,'VEC4'),('WEIGHTS_0',np.float32,'VEC4')): hp['attributes'][k]=v.add(np.ascontiguousarray(np.concatenate([v.A[ai[k]],(ub if k=='TEXCOORD_0' else v.A[ab[k]])[ih]]),t),ty)
    hp['attributes']={k:a for k,a in hp['attributes'].items() if k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')};hp['indices']=v.add(np.concatenate([v.A[hp['indices']].ravel(),r_[v.A[hb_['indices']].ravel()]+oh]).astype(np.uint32),'SCALAR')
    by={}
    for p in B: by.setdefault(p['material'],[]).append(v.A[p['indices']].ravel())
    by[bm].append((T+o).ravel());J['meshes'][1]['primitives']=[dict(attributes=dict(na),indices=v.add(np.concatenate(t).astype(np.uint32),'SCALAR'),material=k,mode=4) for k,t in by.items()]
    v.prune();assert np.array_equal(Q0,v.A[ip['POSITION']])
    for me in J['meshes']:
        for p in me['primitives']:
            nm=J['materials'][p['material']]['name']
            if 'Eyeline' in nm: continue
            r=wytnij(v,p,2 if 'SKIN' not in nm else 1)
            if r: print('dziury',nm[-14:],r)
    v.save(out+'.vrm');pickle.dump(ov,open(out+'.pkl','wb'));print('porty',np.round(PO,4).tolist(),'trójkąty portów i szwu',len(T),'materiały',len(J['materials']),[m['name'] for m in J['materials']],'MB',round(os.path.getsize(out+'.vrm')/1e6,2),'czas',round(time.time()-t0,1))
from canvas import smooth
MUU=.72
KARK=.82;OCZY=.92 # przyciemnienie karku i tęczówki w pliku na dzisiejsze cieniowanie
def klin(M):
    """Płaszczyzna boku twarzy tylko z przodu (z > 5,9 cm). Z boku wisiała na policzku jako oderwana plama; granica leży teraz pod pasmem włosów."""
    return M[:,2]>5.9
KOSC=[(9.5,142.6),(7.4,142.0),(6.35,141.3),(5.5,140.2),(4.95,138.9),(4.35,137.4),(3.2,135.7),(2.6,134.6),(4.5,133.2),(9.5,133.2)]
BRP=np.vstack([smooth([(2.2,147.92),(2.5,148.28),(3.7,148.70),(5.2,148.90),(6.6,148.66),(7.75,147.98)],10),smooth([(7.75,147.98),(6.5,148.40),(5.2,148.58),(3.8,148.34),(2.2,147.92)],10)])
# kreska powieki: linia oka z siatki (LID) pogrubiona ku zewnątrz, z jednym klinem; osobno trzy krótkie kliny rzęs
_g=lambda w:np.array(w,float)
LID=[(2.86,145.12),(3.07,145.53),(3.64,145.89),(4.3,145.99),(4.95,145.88),(5.59,145.60),(6.02,145.30)]
def _pow():
    c=smooth(LID,10);t=np.linspace(0,1,len(c));n=np.gradient(c,axis=0);n=np.stack([-n[:,1],n[:,0]],1);n/=np.linalg.norm(n,axis=1,keepdims=True);n*=np.sign(n[:,1:2]);w=(.03+.33*np.sin(np.pi/2*np.clip(t/.72,0,1)))[:,None]
    return np.vstack([c+n*w,[(6.40,145.62),(6.95,145.80),(6.50,145.36),(6.16,145.10)],(c-n*(.02+.05*np.clip(t*3,0,1))[:,None])[::-1]])
_D=Rys.kreska(_g([(3.25,144.58),(4.1,144.28),(4.9,144.21),(5.4,144.46)]),.07,(.0,.0))
POW=[_pow(),_D]
RZ=[_pow(),_g([(5.55,145.85),(6.05,146.50),(5.95,145.70)]),_g([(5.95,145.60),(6.72,146.12),(6.35,145.42)])]
if __name__=='__main__': buduj()
