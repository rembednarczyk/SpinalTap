"""mia.py co-ile name ... : per clip: trousers before the coat's outer side (cm2), hand depth in the flaps (cm), jerk, hem corner, lowest coat point"""
import json,os,sys
O=os.path.dirname(os.path.abspath(__file__)); G='/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np
import garmentcheck as gc, raster, ruch
from wearcut import nearest
from multiprocessing import Pool
PX=.004
def seen(b,p):
    best=(0,None,None); own=np.unique(b.t[b.layer=='spodnie']); mid=(p[own].max(0)+p[own].min(0))/2
    away=np.cross(p[b.t[:,1]]-p[b.t[:,0]],p[b.t[:,2]]-p[b.t[:,0]]); coat=(b.layer=='plaszcz')&(b.piece!='brzeg'); n=int(1.4/PX)
    for look in ((0,0),(45,0),(90,0),(135,0),(180,0),(225,0),(270,0),(315,0),(0,40),(90,40),(180,40),(270,40)):
        tw=raster.axes(*look)[2]; f,s=raster.shot(p,b.t,look[0],mid,.7,(n,n),look[1]); lid=np.flatnonzero(coat&(away@tw>0))
        g,r=raster.shot(p,b.t[lid],look[0],mid,.7,(n,n),look[1]); on=(f>=0)&(g>=0); on[on]=b.layer[f[on]]=='spodnie'
        if not on.any(): continue
        d=lambda k,s: np.einsum('nk,nkc->nc',s,p[b.t[k]])@tw
        a=d(f[on],s[on])-d(lid[g[on]],r[on]); k=(a>.0005)&(a<.045); c=k.sum()*PX*PX*1e4
        if c>best[0]: best=(round(float(c),1),look,np.round(np.einsum('nk,nkc->nc',s[on][k],p[b.t[f[on][k]]]).mean(0),2).tolist())
    return best
def one(a):
    f,clip,ile=a; b=gc.Ubrany(f'{O}/{f}.vrm'); P=next(iter(json.load(open(f'{O}/{f}.poz.json')).values()))[clip]
    coat=(b.layer=='plaszcz'); flap=np.unique(b.t[coat&(b.piece!='kolnierz')]); flap=flap[b.p[flap,1]<b.p[flap,1].max()*.8]; low=b.p[flap,1].min()
    flap=flap[b.p[flap,1]<1.05]; hem=np.unique(b.t[coat&np.isin(b.piece,('przod_L','plecy_L','przod_R','plecy_R'))]); hem=hem[b.p[hem,1]<low+.002]
    hand=np.array([i for i,n in enumerate(b.names) if '_L_' in n+'' and any(k in n for k in ('Hand','Index','Middle','Ring','Little','Thumb')) or '_R_' in n and any(k in n for k in ('Hand','Index','Middle','Ring','Little','Thumb'))])
    hp=np.unique(b.t[b.layer==gc.SKIN]); hp=hp[(b.w[hp]*np.isin(b.j[hp],hand)).sum(1)>.5]
    X=[b.posed(q)[0] for q in P]; vis=[];deep=[]
    ft=b.t[coat&np.isin(b.piece,('przod_L','plecy_L','przod_R','plecy_R'))]
    for i in range(0,len(P),ile):
        v=seen(b,X[i]); vis.append((*v,i)); k,s=nearest(X[i][hp],X[i],ft,48); at=np.einsum('nk,nkc->nc',s,X[i][ft[k]]); n=np.cross(X[i][ft[k][:,1]]-X[i][ft[k][:,0]],X[i][ft[k][:,2]]-X[i][ft[k][:,0]]); n/=np.linalg.norm(n,axis=1)[:,None]
        d=((X[i][hp]-at)*n).sum(1); d[np.linalg.norm(X[i][hp]-at,axis=1)>.05]=0; deep.append(-d.min()*100)
    sh=ruch.shaken(np.array([ruch.in_hips(b,q,flap) for q in P]))
    w=max(vis); return f'{f} {clip:8} spodnie {w[0]:5.1f} kl {w[3]} {w[1]} {w[2]} (sr {np.mean([v[0] for v in vis]):.1f}) dlon {max(deep):.1f} cm kl {int(np.argmax(deep))*ile} szarp p99 {np.percentile(sh,99):.0f} max {sh.max():.0f} bezruch {sh[-8:].max():.1f} mm; najnizej {min(x[flap,1].min() for x in X)*100:.1f} cm'
if __name__=='__main__':
    ile=int(sys.argv[1])
    with Pool(2) as p:
        for r in p.imap(one,[(f,c,ile) for f in sys.argv[2:] for c in os.environ.get('KLIP','stanie,chód,bieg,zwrot,siad,kucanie').split(',')]): print(r,flush=True)
