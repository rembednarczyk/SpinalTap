import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W, neckline
d,runs=pickle.load(open('stan2.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
top=f.parts['gora'];k=pieces(top);print('koszula',neckline.shirt_of(top,k))
for i in np.unique(k):
    q=W.piece(top,k==i);own,at=W.welded(q.p);p=q.p[at];print('kawałek',i,len(q.t),q.p.min(0).round(3),q.p.max(0).round(3))
    for r in W.loops(W.rims(own[q.t])):
        v=p[r]-p[r].mean(0);s=np.linalg.svd(v,full_matrices=False)[1];print('   pętla',len(r),p[r].min(0).round(3),p[r].max(0).round(3),(s/s[0]).round(3))
q=W.piece(top,k==np.bincount(k).argmax());o=q.p[:,1]<.97
for a in sorted(q.p[o].round(4).tolist(),key=lambda v:(np.arctan2(v[0],v[2]),v[1]))[::3]: print(a,end=' ')
