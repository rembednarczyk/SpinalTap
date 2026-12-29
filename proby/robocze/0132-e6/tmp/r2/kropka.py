import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb
from collar import reach
import collar
for f in sys.argv[1:]:
    g=Glb(f); q=next(m for m in g.json['meshes'] if m['name'].endswith('koszula'))['primitives'][0]
    p=g.array(q['attributes']['POSITION']).astype(float); t=g.array(q['indices']).reshape(-1,3).astype(int); e=np.cumsum([0]+[n for _,n in q['extras']['elementy']]); el={n:t[a:b] for (n,_),a,b in zip(q['extras']['elementy'],e,e[1:])}
    leaf=el['kolnierz']; under=np.concatenate([el[k] for k in('przod','karczek','plecy','listwa') if k in el])
    core=np.array([0,p[leaf][:,:,1].min()-.12,p[leaf][:,:,2].mean()])
    s=[(1/3,1/3),(.6,.2),(.2,.6),(.2,.2),(.5,.5),(.5,0),(0,.5),(.98,.01),(.01,.98),(.01,.01)]
    out=[]
    for a,b in s:
        c=p[leaf[:,0]]*a+p[leaf[:,1]]*b+p[leaf[:,2]]*(1-a-b); out.append(c)
    c=np.concatenate(out); d=c-core; r=np.linalg.norm(d,axis=1); w=d/r[:,None]
    a,e1,e2=p[under[:,0]]-core,p[under[:,1]]-p[under[:,0]],p[under[:,2]]-p[under[:,0]]
    far=np.zeros(len(w))
    s1,s2=np.cross(-a,e1),(np.cross(-a,e1)*e2).sum(1)
    for k,v in enumerate(w):
        h=np.cross(v,e2); det=(e1*h).sum(1); ff=1/np.where(abs(det)<1e-12,np.inf,det); u=-(a*h).sum(1)*ff; vv=(s1@v)*ff; far[k]=(s2*ff)[(u>=0)&(vv>=0)&(u+vv<=1)&(ff!=0)].max(initial=0)
    gap=(r-far)*1000; front=(c[:,2]<-.02)&(far>0)
    i=np.flatnonzero(front); i=i[np.argsort(gap[i])][:0]
    fr=np.flatnonzero((c[:,2]<c[:,2].min()+.06)&(far>0)); o=fr[np.argsort(gap[fr])][:14]
    print(f[-12:],[(np.round(c[k]*1000).astype(int).tolist(),round(gap[k],1)) for k in o])
