# oprm.py <png>...: oprawka (obręcze z siatki): grubość ciemnej linii w px i udział przerw po kącie
import sys,json,numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
from scipy.ndimage import map_coordinates as mc
for p in sys.argv[1:]:
    m=json.load(open(p[:-4]+'.json')); s=[s for s in m['siatki'] if s['nazwa'].endswith('Face_primitive1')][0]; L=np.array(Image.open(p).convert('L')).astype(float)
    P=np.array(s['at']).reshape(-1,3); I=np.array(s['I']); u,inv=np.unique(P[I].round(2),axis=0,return_inverse=True); T=inv.reshape(-1,3); e=np.concatenate([T[:,:2],T[:,1:]]); c,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(u),)*2),directed=False)
    o=[]
    for q in range(c):
        if (l[T[:,0]]==q).sum()!=96: continue
        w=u[l==q][:,:2]; C=(w.min(0)+w.max(0))/2; d=w-C; a=np.arctan2(d[:,1],d[:,0]); r=np.hypot(*d.T); wid=[];gap=[]
        for t in np.linspace(-np.pi,np.pi,180,endpoint=False):
            k=np.argsort(abs(np.angle(np.exp(1j*(a-t)))))[:6]; R=r[k].mean(); g=np.arange(R-5,R+5.01,.25); pr=mc(L,[C[1]+g*np.sin(t)-.5,C[0]+g*np.cos(t)-.5],order=1); sk=np.median(np.r_[pr[:6],pr[-6:]]); dk=pr<.7*sk
            wid.append(dk.sum()*.25); gap.append(dk.sum()==0)
        o.append((round(float(np.median(wid)),2),round(100*np.mean(gap),1),round(float(np.percentile(wid,5)),2)))
    print(p.split('/',1)[1],'d',m['d'],'obręcze (mediana px, przerwy %, 5 percentyl):',o)
