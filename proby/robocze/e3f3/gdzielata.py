import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
import raster
for f in sys.argv[1:]:
    b=gc.Ubrany(D+f'/mori/{f}.vrm'); P=poses('ost','1',f,'kucanie')
    skirt=gc.sheet(b); hem=(b.layer=='fartuch')&(b.piece=='przod')&~skirt
    print(f,'trojkaty brzegu',hem.sum(),'arkusza',skirt.sum(), 'wagi', b.w.shape)
    for i,look in ((28,(0,40)),(24,(0,40))):
        p,_=b.posed(P[i]); own=np.unique(b.t[~np.isin(b.layer,(gc.SKIN,gc.SHOES,gc.HEAD))]); mid,half=(p[own].max(0)+p[own].min(0))/2,np.linalg.norm(np.ptp(p[own],axis=0))/2; side=int(2*half/gc.PIXEL)
        away=np.cross(p[b.t[:,1]]-p[b.t[:,0]],p[b.t[:,2]]-p[b.t[:,0]]); tw=raster.axes(*look)[2]
        fr,sh=raster.shot(p,b.t,look[0],mid,half,(side,side),look[1])
        lid=np.flatnonzero((b.layer=='fartuch')&(b.piece=='przod')&~hem&(away@tw>0)); bk,pt=raster.shot(p,b.t[lid],look[0],mid,half,(side,side),look[1])
        on=(fr>=0)&(bk>=0); on[on]=hem[fr[on]]
        lo,hi=fr[on],lid[bk[on]]; dl=np.einsum('nk,nkc->nc',sh[on],p[b.t[lo]]); dh=np.einsum('nk,nkc->nc',pt[on],p[b.t[hi]]); ah=(dl-dh)@tw; k=(ah>gc.SHOWS)&(ah<gc.UNDER)
        rl=np.einsum('nk,nkc->nc',sh[on],b.p[b.t[lo]])[k]; rh=np.einsum('nk,nkc->nc',pt[on],b.p[b.t[hi]])[k]
        for q,w,a in list(zip(rl,rh,ah[k]))[:8]: print(i,look,'brzeg w spoczynku',np.round(q*100,1),'nad arkuszem',np.round(w*100,1),'o cm',round(a*100,2))
