"""Płótno twarzy: rysunek w walcu (s,y) w metrach, s = kąt*RS, oś walca (0,y,Z0)."""
import numpy as np,ctypes
from PIL import Image,ImageDraw,ImageFilter
from scene import D
RS=.09;Z0=-.02
S0,S1,Y0,Y1=-.15,.15,1.47,1.77
PX=7000 # px na metr
CW,CH=int((S1-S0)*PX),int((Y1-Y0)*PX)
def cyl(P): return np.arctan2(P[...,0],-(P[...,2]-Z0))*RS,P[...,1]
def smooth(pts,n=14):
    p=np.array(pts,float)
    if len(p)<3: return np.linspace(p[0],p[-1],n)
    q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);o=[]
    for i in range(1,len(q)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None];a,b,c,d=q[i-1:i+3]
        o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t**2+(-a+3*b-3*c+d)*t**3))
    return np.vstack(o+[p[-1:]])
class Canvas:
    def __init__(s,skin): s.im=Image.new('RGB',(CW,CH),tuple(int(c*255) for c in skin))
    def xy(s,p): p=np.asarray(p,float);return np.stack([(p[...,0]-S0)*PX,(Y1-p[...,1])*PX],-1)
    def _polys(s,ps,col,a,blur):
        al=np.vstack(ps);pad=3+int(blur*PX*3);x0,y0=np.floor(al.min(0)).astype(int)-pad;x1,y1=np.ceil(al.max(0)).astype(int)+pad
        x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,CW),min(y1,CH)
        if x1<=x0 or y1<=y0: return
        m=Image.new('L',(x1-x0,y1-y0));d=ImageDraw.Draw(m)
        for p in ps: d.polygon([tuple(v) for v in p-[x0,y0]],fill=255)
        if blur: m=m.filter(ImageFilter.GaussianBlur(blur*PX))
        s.im.paste(tuple(int(c*255) for c in col),(x0,y0),m.point(lambda v:int(v*a)))
    def stroke(s,pts,w,col,a=1,blur=0,taper=(0.1,.1),mirror=False):
        """Kreska o zmiennej szerokości; w w metrach (największa)."""
        o=[]
        for sg in ((1,-1) if mirror else (1,)):
            c=smooth(pts)*[sg,1];c=s.xy(c);n=len(c);t=np.linspace(0,1,n)
            k=np.minimum(1,np.minimum(taper[0]+t*3,taper[1]+(1-t)*3));g=np.gradient(c,axis=0);g=np.stack([-g[:,1],g[:,0]],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
            h=(w*PX/2*k)[:,None];o.append(np.vstack([c+g*h,(c-g*h)[::-1]]))
        for p in o: s._polys([p],col,a,blur)
    def fill(s,pts,col,a=1,blur=0,mirror=False,smoothed=True):
        for sg in ((1,-1) if mirror else (1,)):
            p=np.array(pts,float)*[sg,1]
            if smoothed: p=smooth(np.vstack([p,p[:1]]))
            s._polys([s.xy(p)],col,a,blur)
    def ell(s,c,r,col,a=1,blur=0,mirror=False):
        t=np.linspace(0,2*np.pi,48)[:-1];s.fill(np.stack([c[0]+r[0]*np.cos(t),c[1]+r[1]*np.sin(t)],1),col,a,blur,mirror,False)
    def sample(s,S,Y):
        a=np.asarray(s.im).astype(np.float32);x=((S-S0)*PX).clip(0,CW-1).astype(int);y=((Y1-Y)*PX).clip(0,CH-1).astype(int);return a[y,x]
B=ctypes.CDLL(D+'bake.so')
def posmap(UV,T,P,size=2048):
    o=np.zeros((size,size,4),np.float32);c=lambda a:np.ascontiguousarray(a).ctypes.data_as(ctypes.c_void_p)
    UV=np.ascontiguousarray(UV,np.float32);T=np.ascontiguousarray(T,np.int32);P=np.ascontiguousarray(P,np.float32)
    B.bake(size,size,len(T),c(T),c(UV),c(P),c(o));return o
def tube(pts,r,n=6,closed=False):
    """Rurka wzdłuż łamanej; zwraca P,N,UV,T."""
    p=np.array(pts,float);m=len(p);g=(np.roll(p,-1,0)-np.roll(p,1,0)) if closed else np.gradient(p,axis=0)
    g/=np.linalg.norm(g,axis=1,keepdims=True);r=np.broadcast_to(r,(m,));P=[];N=[];up=np.array([0,.3,1.]);
    for i in range(m):
        a=np.cross(g[i],up);a/=np.linalg.norm(a)+1e-9;b=np.cross(g[i],a)
        for k in range(n):
            t=2*np.pi*k/n;v=a*np.cos(t)+b*np.sin(t);P.append(p[i]+v*r[i]);N.append(v)
    T=[]
    for i in range(m if closed else m-1):
        for k in range(n):
            a=i*n+k;b=i*n+(k+1)%n;c=((i+1)%m)*n+k;d=((i+1)%m)*n+(k+1)%n;T+=[[a,c,b],[b,c,d]]
    T=np.array(T);P=np.array(P);N=np.array(N)
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    if (f*N[T[:,0]]).sum()<0: T=T[:,::-1]
    return P,N,np.zeros((len(P),2)),T
