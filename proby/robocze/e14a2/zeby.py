"""Zęby brzegu cienia nogi: odchyłka brzegu od gładkiej krzywej (mm), widoki arkusza i światło z obu stron."""
from see import *
from scipy.signal import savgol_filter
from scipy.spatial import cKDTree
def pole(turn,way,half=.45,mid=(0,.45,0),size=(700,900)):
    p,n=posed();w,h=size
    front,share=raster.shot(p,T,turn,mid,half,(w,h),0);o=front>=0;k,s=front[o],share[o]
    nn=np.einsum('nk,nkc->nc',s,n[T[k]]);nn/=np.linalg.norm(nn,axis=1)[:,None]
    rp,rn=(np.einsum('nk,nkc->nc',s,v[T[k]]) for v in(P,N));rn/=np.linalg.norm(rn,axis=1)[:,None]
    right,_,to=raster.axes(turn,0);flat=to*[1,0,1];flat/=np.linalg.norm(flat)
    t=nn@(lambda v:v/np.linalg.norm(v))(flat*.64+right*.6*way+np.array([0,.42,0]))
    return o,rp,rn,t,kind[k]==0
ZBIOR={}
def brzeg(turn,way):
    k=(turn,way)
    if k not in ZBIOR: ZBIOR[k]=pole(turn,way)
    o,rp,rn,t,skin=ZBIOR[k]
    lv=bodylines.levels(rp,rn,.001);tt=t+(lv-128)/80
    F=np.full(o.shape,np.nan);F[o]=np.where(skin,tt-.1,np.nan);X=np.full(o.shape,np.nan);X[o]=rp[:,0];Y=np.full(o.shape,np.nan);Y[o]=rp[:,1]
    mp=half=.45;mm=2*.45/o.shape[0]*1000;out=[]
    A=np.full(o.shape,np.nan);A[o]=bodylines.about_the_leg(abs(rp[:,0]),rp[:,2],rp[:,1])
    for side in(-1,1):
        G=np.where(X*side>0,F,np.nan);ca=[]
        for r in range(o.shape[0]):
            g=G[r];v0,v1=g[:-1],g[1:];z=np.flatnonzero((v0<0)&(v1>=0) if way>0 else (v0>=0)&(v1<0))
            ca.append([(i+v0[i]/(v0[i]-v1[i]))*mm for i in z])
        hh=.9-np.arange(o.shape[0])*mm/1000;best=np.full(len(ca),np.nan)
        for start in (.78,.7,.6):
            r0=int(np.argmin(abs(hh-start)))
            for x0 in ca[r0]:
                e=np.full(len(ca),np.nan);e[r0]=x0
                for st in(-1,1):
                    x=x0;r=r0+st;gap=0
                    while 0<=r<len(ca) and gap<6:
                        c=[v for v in ca[r] if abs(v-x)<4+gap]
                        if c: x=min(c,key=lambda v:abs(v-x));e[r]=x;gap=0
                        else: gap+=1
                        r+=st
                if np.isfinite(e).sum()>np.isfinite(best).sum(): best=e
        rows=best
        az=np.array([A[r,int(round(v/mm))] if np.isfinite(v) else np.nan for r,v in enumerate(rows)])[(hh>.52)&(hh<.82)]
        h=hh;e=rows;m=(h>.52)&(h<.82);q=e[m]
        ok=~np.isnan(q)
        if ok.sum()<60: out.append('   -     ');continue
        q=np.interp(np.arange(len(q)),np.flatnonzero(ok),q[ok]);d=q-savgol_filter(q,min(121,len(q)//2*2-1),2);out.append('%4.1f/%4.1f %3.0f [%4.0f %4.0f]'%(np.abs(d).max(),d.std(),ok.mean()*100,*np.nanpercentile(az,(10,90))))
    return out
def tabela():
    for t,nm in((0,'przód'),(-45,'ukos'),(-90,'bok'),(-180,'tył'),(45,'ukos2'),(-135,'ukos tył')):
        print(nm,'światło +:',*brzeg(t,1),' światło -:',*brzeg(t,-1))
if __name__=='__main__': tabela()
