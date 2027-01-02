"""Luz części do ciała na obwodzie: m3.py część y..."""
import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wholebody as wb
d,runs=pickle.load(open('szafa.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
b=[q for q in f.unseen if q.mesh=='Cialo.baked'];P=np.concatenate([q.p for q in b]);T=np.concatenate([b[0].t,b[1].t+len(b[0].p)])
def prom(c,mid,side,far):
    """promień po kątach co 15 stopni: odcinki przecięcia, near: najmniejszy, far: największy"""
    a=np.degrees(np.arctan2(c[:,0]-mid[0],c[:,1]-mid[1]));r=np.linalg.norm(c-mid,axis=1);o=[]
    for k in range(-180,180,15):
        m=abs((a-k+180)%360-180)<7.5
        o.append((r[m].max() if far else r[m].min())*1000 if m.any() else np.nan)
    return np.array(o)
part=sys.argv[1]
for q in [q for q in f.unseen if q.extras.get('czesc')==part][:1]:
  for y in map(float,sys.argv[2].split(',')):
    for s in ((1,-1) if part!='kurtka' and y<.7 else (0,)):
        c=wb.slice_at(P,T,y);g=wb.slice_at(q.p,q.t,y)
        sel=lambda c:c[(c[:,0]*s>0)&(abs(c[:,0])<.2)] if s else c[abs(c[:,0])<(.25 if part=='spodnie' else .16)]
        c,g=sel(c),sel(g)
        if not len(g): print(y,s,'brak');continue
        mid=(c.min(0)+c.max(0))/2;C=prom(c,mid,s,True)
        print(y,s,'mid',mid.round(3),'wewn',(prom(g,mid,s,False)-C).round(0),'zewn',(prom(g,mid,s,True)-C).round(0))
