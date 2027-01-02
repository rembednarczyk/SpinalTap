import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wholebody as wb, wardrobe as W
d,runs=pickle.load(open('stan2.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
b=f.unseen;P=np.concatenate([q.p for q in b]);T=np.concatenate([b[0].t,b[1].t+len(b[0].p)])
rest=f.parts[f'reszta {model.BODY}'];sh=W.piece(rest,slice(runs['Shoes_01'][0],sum(runs['Shoes_01'])));q=W.piece(sh,pieces(sh)==5)
for y in (.2,.22,.236,.24,.244):
    c=wb.slice_at(P,T,y);c=c[(c[:,0]>0)&(c[:,0]<.2)];g=wb.slice_at(q.p,q.t,min(y,.236))
    print(y,'ciało',c.min(0).round(3),c.max(0).round(3),len(c),'but',g.min(0).round(3),g.max(0).round(3),len(g))
