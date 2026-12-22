"""Malowanie tekstur na płasko: kształt rysowany w cm (rzut z przodu), odczyt przez mapę położeń w UV, krawędzie bez rozmycia."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
from canvas import smooth
from gbr import hx
def mapa(P,N,U,T,n):
    """Położenie i normalna każdego teksela (n×n) z trójkątów UV; NaN poza wyspami."""
    M=np.full((n,n,6),np.nan,np.float32);A=np.concatenate([P,N],1)
    for t in T:
        u=U[t]*n-.5;x0,y0=np.floor(u.min(0)).astype(int)-1;x1,y1=np.ceil(u.max(0)).astype(int)+2;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,n),min(y1,n)
        a,b,c=u;d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9 or x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1));w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d;w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d;w0=1-w1-w2;e=-.02;k=(w0>=e)&(w1>=e)&(w2>=e)
        if not k.any(): continue
        W=np.stack([w0[k],w1[k],w2[k]],1);M[Y[k],X[k]]=W@A[t]
    return M
class Rys:
    """Warstwy w rzucie z przodu, 0,005 cm na piksel."""
    def __init__(s,x=(-10,10),y=(132,152),k=200):
        s.x,s.y,s.k=x,y,k;s.size=(int((x[1]-x[0])*k),int((y[1]-y[0])*k));s.w=[]
    def _px(s,p): p=np.asarray(p,float);return [((a-s.x[0])*s.k,(s.y[1]-b)*s.k) for a,b in p]
    def maska(s,polys):
        m=Image.new('L',s.size);d=ImageDraw.Draw(m)
        for p in polys: d.polygon(s._px(p),fill=255)
        return m
    def fill(s,pts,col,mirror=False,smoothed=True,warunek=None):
        p=smooth(pts,12,True) if smoothed else np.array(pts,float);s.w.append((s.maska([p*[g,1] for g in((1,-1) if mirror else (1,))]),hx(col)*255,warunek))
    def ell(s,c,r,col,rot=0,mirror=False):
        t=np.linspace(0,2*np.pi,60)[:-1];q=np.radians(rot);x,y=r[0]*np.cos(t),r[1]*np.sin(t);s.fill(np.stack([c[0]+x*np.cos(q)-y*np.sin(q),c[1]+x*np.sin(q)+y*np.cos(q)],1),col,mirror,False)
    @staticmethod
    def kreska(pts,w,taper=(0,0),belly=.5):
        c=smooth(pts) if len(pts)>2 else np.linspace(pts[0],pts[1],12);t=np.linspace(0,1,len(c));k=np.where(t<belly,taper[0]+(1-taper[0])*np.sin(np.pi/2*t/belly),taper[1]+(1-taper[1])*np.sin(np.pi/2*(1-t)/(1-belly)));g=np.gradient(c,axis=0);g=np.stack([-g[:,1],g[:,0]],1);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9;h=(w/2*k)[:,None];return np.vstack([c+g*h,(c-g*h)[::-1]])
    def stroke(s,pts,w,col,taper=(0,0),mirror=False,belly=.5): s.fill(s.kreska(np.array(pts,float),w,taper,belly),col,mirror,False)
    def na(s,col,M,przod=2.):
        """Nakłada warstwy na teksturę przez mapę położeń (cm). Tylko powierzchnia zwrócona do przodu (z > przod)."""
        ok=np.isfinite(M[...,0])&(M[...,2]>przod);xy=[(s.y[1]-M[ok][:,1])*s.k,(M[ok][:,0]-s.x[0])*s.k];C=col[ok]
        for m,c,war in s.w:
            a=nd.map_coordinates(np.asarray(m,np.float32)/255,xy,order=1,mode='constant')[:,None]
            if war is not None: a=a*war(M[ok])[:,None]
            C=C*(1-a)+c*a
        col[ok]=C;return col
def rozlej(col,ok):
    """Kolor najbliższego teksela poza wyspami (bez jasnych obwódek przy mipmapach)."""
    i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);return col[tuple(i)]
def progi(L,prog,kol,sig=2.):
    """Dowolny gradient na płaskie plamy: rozmyta jasność cięta progami, krawędź na jeden piksel."""
    g=nd.gaussian_filter(L.astype(np.float32),sig);gx=np.hypot(*np.gradient(g))+1e-4;o=np.tile(np.array(kol[0],np.float32),L.shape+(1,))
    for p,c in zip(prog,kol[1:]): a=np.clip((g-p)/np.maximum(gx,.05)+.5,0,1)[...,None];o=o*(1-a)+np.array(c,np.float32)*a
    return o
def ostro(a,sig,prog=.5):
    g=nd.gaussian_filter(a.astype(np.float32),sig);gx=np.hypot(*np.gradient(g))+1e-5;return np.clip((g-prog)/gx+.5,0,1)
