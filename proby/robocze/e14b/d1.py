import sys;sys.path.insert(0,"/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e14b")
from lib import *
import wardrobe as W
d,runs=pickle.load(open('szafa.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
q=[q for q in f.unseen if q.extras.get('czesc')=='spodnie'][0]
b=[q for q in f.unseen if q.mesh=='Cialo.baked']
for s in b:
    o=(abs(s.p[:,0]-.08)<.03)&(abs(s.p[:,1]-.765)<.02)&(s.p[:,2]>.05);x=s.p[o]
    D,k,n=W.nearest(x,q.p,q.t)
    for a,c,m,e in zip(x,D,n,s.n[o]): print(a.round(3),'d %.1f'%(c*1000),'n',m.round(2),'zgodność %.2f'%(m@e))
v=q.p[(abs(q.p[:,0]-.08)<.035)&(abs(q.p[:,1]-.765)<.03)&(q.p[:,2]>.05)];print(v.round(3))
