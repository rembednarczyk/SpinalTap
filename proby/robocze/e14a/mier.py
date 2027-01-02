from rend import *
import pickle,numpy as np,sys
b=pickle.load(open(sys.argv[1] if len(sys.argv)>1 else 'cialo.pkl','rb'))
P=np.concatenate([q.p for q in b]);T=np.concatenate([b[0].t,b[1].t+len(b[0].p)]);K=np.r_[np.zeros(len(b[0].t)),np.ones(len(b[1].t))]
c=P[T].mean(1)
print('tr',len(T),len(b[1].t))
m=(abs(P[:,0])<.0015)&(P[:,1]<.95)&(P[:,1]>.7)
for i in np.flatnonzero(m)[np.argsort(P[m,2])]: print(np.round(P[i]*1000,1),end=' ')
print()
# najniższy punkt materiału z przodu i z tyłu w kolumnach x
q=b[1];C=q.p[q.t].reshape(-1,3);C=C[C[:,1]<.96]
for s,n in((-1,'przod'),(1,'tyl')):
    for x0 in(0,.01,.02,.03,.045,.06,.08,.1,.12,.14,.16):
        h=C[(abs(abs(C[:,0])-x0)<.004)&(C[:,2]*s>-.02)]
        if len(h): print(n,x0,round(h[:,1].min()*1000),round(h[:,1].max()*1000),end=' | ')
    print()
