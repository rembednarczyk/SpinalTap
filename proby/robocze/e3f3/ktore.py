import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
pk,who,name,clip=sys.argv[1:5]
b=gc.Ubrany(D+f'/mori/{name}.vrm')
own=ruch.front(b)
for fr in map(int,sys.argv[5:]):
    P=poses(pk,who,name,clip)[fr]; v=gc.patches(b,P).get(('spodnie','fartuch')); print('klatka',fr,v)
    if not v: continue
    look=v[1]; p,_=b.posed(P); cl=np.unique(b.t[~np.isin(b.layer,(gc.SKIN,gc.SHOES,gc.HEAD))])
    mid,half=(p[cl].max(0)+p[cl].min(0))/2,np.linalg.norm(np.ptp(p[cl],axis=0))/2; side=int(2*half/gc.PIXEL)
    tw=raster.axes(*look)[2]; away=np.cross(p[b.t[:,1]]-p[b.t[:,0]],p[b.t[:,2]]-p[b.t[:,0]])
    front,sh=raster.shot(p,b.t,look[0],mid,half,(side,side),look[1])
    lid=np.flatnonzero((b.layer=='fartuch')&(b.piece=='przod')&(away@tw>0)&np.isin(b.t,own).all(1))
    back,pt=raster.shot(p,b.t[lid],look[0],mid,half,(side,side),look[1])
    on=(front>=0)&(back>=0); on[on]=b.layer[front[on]]=='spodnie'
    f,k=front[on],lid[back[on]]
    d=lambda t,s:np.einsum('nk,nkc->nc',s,p[b.t[t]])
    a=(d(f,sh[on])-d(k,pt[on]))@tw; m=(a>.001)&(a<.06)
    rest=np.einsum('nk,nkc->nc',pt[on][m],b.p[b.t[k[m]]]); un=away[k[m]]/np.linalg.norm(away[k[m]],axis=1,keepdims=True)
    for r,x,n in list(zip(rest,a[m],un@tw))[:8]: print('  plachta w spocz.',r,'przed o mm',round(x*1000),'skos',round(float(n),2))
