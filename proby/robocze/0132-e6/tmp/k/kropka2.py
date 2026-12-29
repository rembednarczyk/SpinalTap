import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb
for f in sys.argv[1:]:
    g=Glb(f); q=next(m for m in g.json['meshes'] if m['name'].endswith('koszula'))['primitives'][0]
    p=g.array(q['attributes']['POSITION']).astype(float); t=g.array(q['indices']).reshape(-1,3).astype(int); e=np.cumsum([0]+[n for _,n in q['extras']['elementy']]); el={n:t[a:b] for (n,_),a,b in zip(q['extras']['elementy'],e,e[1:])}
    leaf=el['kolnierz']
    core=np.array([0,p[leaf][:,:,1].min()-.12,p[leaf][:,:,2].mean()])
    a,e1,e2=p[leaf[:,0]]-core,p[leaf[:,1]]-p[leaf[:,0]],p[leaf[:,2]]-p[leaf[:,0]]
    s1=np.cross(-a,e1); s2=(s1*e2).sum(1); out=[]
    for name in el:
        if name=='kolnierz': continue
        for i in np.unique(el[name]):
            d=p[i]-core; r=np.linalg.norm(d); v=d/r; h=np.cross(v,e2); det=(e1*h).sum(1); ff=1/np.where(abs(det)<1e-12,np.inf,det)
            u=-(a*h).sum(1)*ff; vv=(s1@v)*ff; far=(s2*ff)[(u>=0)&(vv>=0)&(u+vv<=1)&(ff!=0)]
            if len(far) and abs(far.max()-r)<.012 and p[i,2]<0: out.append(((far.max()-r)*1000,name,(p[i]*1000).round().astype(int).tolist()))
    out.sort(key=lambda x:x[0]); print(f[-16:]); [print(' %.1f'%x[0],*x[1:]) for x in out[:14]]
