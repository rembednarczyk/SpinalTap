import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W
d,runs=pickle.load(open('stan2.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
rest=f.parts[f'reszta {model.BODY}'];sh=W.piece(rest,slice(runs['Shoes_01'][0],sum(runs['Shoes_01'])))
k=pieces(sh)
for i in np.unique(k):
    q=W.piece(sh,k==i);own,at=W.welded(q.p);r=np.unique(W.rims(own[q.t]));p=q.p[at]
    print(i,len(q.t),q.p.min(0).round(3),q.p.max(0).round(3),'brzegi y',np.unique(p[r,1].round(3))[:12],len(r),'poziomy',np.unique(p[:,1].round(3))[-8:])
c=f.parts['dol'];k=pieces(c);m=W.piece(c,k==np.bincount(k).argmax());own,at=W.welded(m.p);p=m.p[at];r=np.unique(W.rims(own[m.t]))
print('spodnie brzegi',np.unique(p[r,1].round(2),return_counts=True));u=p[:,1]>.9
print('poziomy',np.unique(p[u,1].round(3)))
o=(m.p[:,1]>.93)&(m.p[:,2]>0)&(abs(m.p[:,0])<.08);im=np.asarray(m.image.convert('RGB'));print(im.shape)
for a,uv in sorted(zip(m.p[o].round(3).tolist(),m.uv[o].tolist()),key=lambda v:v[0][1])[-24:]: print(a,im[int(uv[1]%1*im.shape[0]),int(uv[0]%1*im.shape[1])])
