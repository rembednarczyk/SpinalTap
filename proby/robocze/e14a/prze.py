from rend import *
import pickle,wholebody as W,sys
def o(f):
    b=pickle.load(open(f,'rb'));return np.concatenate([q.p for q in b]),np.concatenate([b[0].t,b[1].t+len(b[0].p)])
S=[o(f) for f in sys.argv[1:]]
for y in np.arange(.56,.81,.01):
    r=[]
    for p,t in S:
        c=W.slice_at(p,t,y);l=c[(c[:,0]>0)&(c[:,0]<.2)]
        r.append('%5.1f/%5.1f'%(l[:,0].min()*2000,np.ptp(l[:,0])*1000))
    print('%.2f'%y,'  '.join(r))
