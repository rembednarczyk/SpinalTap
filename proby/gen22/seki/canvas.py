"""Płótno: rysunek w cm (rzut z przodu x,y albo z boku z,y) przenoszony na UV przez odwzorowanie powierzchni."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
def smooth(pts,n=12,closed=False):
    p=np.array(pts,float)
    if len(p)<3 and not closed: return np.linspace(p[0],p[-1],n)
    q=np.vstack([p[-1:],p,p[:2]]) if closed else np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);o=[]
    for i in range(1,len(q)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None];a,b,c,d=q[i-1:i+3];o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t**2+(-a+3*b-3*c+d)*t**3))
    return np.vstack(o+[q[-2:-1]])
class Map2:
    def __init__(s,A,UV): s.l=LinearNDInterpolator(A,UV);s.n=NearestNDInterpolator(A,UV)
    def __call__(s,p):
        p=np.asarray(p,float);r=s.l(p);b=np.isnan(r[:,0]);r[b]=s.n(p[b]) if b.any() else r[b];return r
class Canvas:
    def __init__(s,size,front,sideL,sideR,base):
        s.n=size;s.front=front;s.side={-1:sideL,1:sideR};s.im=Image.new('RGB',(size,size),s.c(base));s.sh=Image.new('L',(size,size),128)
    @staticmethod
    def c(col): return tuple(int(round(v*255)) for v in col)
    def px(s,p,view): return (s.front if view=='f' else s.side[view])(p)*s.n
    def _put(s,poly,col,a,blur,tgt,holes=()):
        poly=np.asarray(poly);x0,y0=np.floor(poly.min(0)).astype(int)-4-int(3*blur);x1,y1=np.ceil(poly.max(0)).astype(int)+4+int(3*blur);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,s.n),min(y1,s.n)
        if x1<=x0 or y1<=y0: return
        m=Image.new('L',(x1-x0,y1-y0));ImageDraw.Draw(m).polygon([tuple(v) for v in poly-[x0,y0]],fill=255)
        if blur: m=m.filter(ImageFilter.GaussianBlur(blur))
        if a<1: m=m.point(lambda v:int(v*a))
        if tgt=='a': s.im.paste(255,(x0,y0),m)
        elif tgt=='c': s.im.paste(s.c(col),(x0,y0),m)
        else: s.sh.paste(int(col),(x0,y0),m)
    def fill(s,pts,col,a=1,blur=0,mirror=False,smoothed=True,view='f',tgt='c'):
        p=smooth(pts,12,True) if smoothed else np.array(pts,float)
        for sg in ((1,-1) if mirror else (1,)): s._put(s.px(p*[sg,1] if view=='f' else p,view if view=='f' else view*sg),col,a,blur,tgt)
    def shade(s,pts,v=0,**k): s.fill(pts,v,tgt='s',**k)
    def ell(s,c,r,col,rot=0,**k):
        t=np.linspace(0,2*np.pi,40)[:-1];x=r[0]*np.cos(t);y=r[1]*np.sin(t);q=np.radians(rot);s.fill(np.stack([c[0]+x*np.cos(q)-y*np.sin(q),c[1]+x*np.sin(q)+y*np.cos(q)],1),col,smoothed=False,**k)
    def stroke(s,pts,w,col,a=1,taper=(0,0),mirror=False,view='f',tgt='c',belly=.5):
        """w: największa szerokość w cm; taper: ułamek szerokości na końcach."""
        c0=smooth(pts)
        for sg in ((1,-1) if mirror else (1,)):
            c=c0*[sg,1] if view=='f' else c0;vv=view if view=='f' else view*sg;n=len(c);t=np.linspace(0,1,n);k=np.where(t<belly,taper[0]+(1-taper[0])*np.sin(np.pi/2*t/belly),taper[1]+(1-taper[1])*np.sin(np.pi/2*(1-t)/(1-belly)))
            g=np.gradient(c,axis=0);g=np.stack([-g[:,1],g[:,0]],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;h=(w/2*k)[:,None]
            s._put(np.vstack([s.px(c+g*h,vv),s.px(c-g*h,vv)[::-1]]),col,a,0,tgt)
    def out(s,n): return np.asarray(s.im.resize((n,n),Image.BOX)),np.asarray(s.sh.filter(ImageFilter.GaussianBlur(s.n/n*.8)).resize((n,n),Image.BOX))
