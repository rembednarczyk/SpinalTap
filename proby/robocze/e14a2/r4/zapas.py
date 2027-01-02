import sys;sys.path.insert(0,'.')
from lib import *
import wholebody as wb
f,(kind,P,N,J,W,T,UV)=stan()
b=f.part('Bottoms')
print('y   ciało tył|przód   spodnie tył|przód ; przy x=.05,.08,.11: tył ciało/spodnie')
for y in np.arange(.60,1.05,.02):
    r=[]
    for p,t in((P,T),(b.p,b.t)):
        c=wb.slice_at(p,t,y);r.append(c[np.abs(c[:,0])<.2]) if len(c) else r.append(None)
    s='%.2f '%y
    for c in r: s+=' -' if c is None or not len(c) else '  %4.0f|%4.0f'%(c[:,1].max()*1000,c[:,1].min()*1000)
    for x in(.05,.08,.11):
        v=[c[np.abs(np.abs(c[:,0])-x)<.008,1].max()*1000 if c is not None and len(c) and (np.abs(np.abs(c[:,0])-x)<.008).any() else np.nan for c in r];s+='  %4.0f/%4.0f'%tuple(v)
    print(s)
