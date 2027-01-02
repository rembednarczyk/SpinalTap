from rend import *
from p3 import raw,R
import shape
b=raw(R+'packages/app/public/models/base-female.vrm',1,'SKIN'); m=raw(R+'packages/app/public/models/mori.vrm',1,'SKIN')
from collections import Counter
def weld(ps,ts,tol=1e-4):
    P=np.concatenate(ps);o=np.cumsum([0]+[len(p) for p in ps]);T=np.concatenate([t+k for t,k in zip(ts,o)])
    q,f,own=np.unique(np.round(P/tol).astype(int),axis=0,return_index=True,return_inverse=True);T=own.ravel()[T]
    T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];return P[f],T
def rim(T):
    c=Counter();[c.update((tuple(sorted((a,b))),tuple(sorted((b,d))),tuple(sorted((a,d))))) for a,b,d in T.tolist()]
    return [e for e,k in c.items() if k==1],[e for e,k in c.items() if k>2]
if __name__=='__main__':
    for name,parts in(('bf',b[:3]),('bf 0+1',b[:2]),('mori',m[:3])):
        P,T=weld(*zip(*parts));r,x=rim(T);Y=P[np.array(r).ravel()] if r else np.zeros((0,3))
        print(name,len(P),len(T),'rim',len(r),'nonmanifold',len(x),np.histogram(Y[:,1],12) if len(Y) else '')
    for s,parts in(('bf',b),('mori',m)):
        r,_=rim(weld(*zip(*parts[1:2]))[1]);P,_=weld(*zip(*parts[1:2]));q=P[np.unique(r)];print(s,'foot rim',len(q),q[q[:,0]<0][np.argsort(q[q[:,0]<0][:,2])].round(4).tolist())
