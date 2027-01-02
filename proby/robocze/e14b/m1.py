import sys;sys.path.insert(0,"/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e14b")
from lib import *
import wholebody as wb
f,F,b=stan();T=f.part('Tops');k=pieces(T);B=f.part('Bottoms');S=f.part('Shoes')
def loops(q):
    _,o=np.unique(np.round(q.p/2e-5).astype(int),axis=0,return_inverse=True);o=o.ravel();r=np.zeros(o.max()+1,int);r[o]=np.arange(len(o));t=o[q.t]
    d=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);e=np.sort(d,1);_,a,i,n=np.unique(e,axis=0,return_index=True,return_inverse=True,return_counts=True)
    dup=pd=len(d)-len(np.unique(d,axis=0));v=np.unique(d[n[i.ravel()]==1]);p=q.p[r[v]]
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    g=d[n[i.ravel()]==1];c,l=connected_components(coo_matrix((np.ones(len(g)),(g[:,0],g[:,1])),(o.max()+1,)*2),False);l=l[v]
    print(' krawędzi >2:',(n>2).sum(),'zła orientacja:',dup)
    for z in np.unique(l): w=p[l==z];print('   pętla',len(w),w.min(0).round(3),w.max(0).round(3))
for n,q in (('kurtka 0',sub(T,[0],k)),('kurtka 1',sub(T,[1],k)),('bluzka',sub(T,[3],k)),('wylogi',sub(T,[2],k)),('kolnierz',sub(T,[4],k)),('nogawki',sub(B,[0])),('buty',S)): print(n);loops(q)
P=np.concatenate([q.p for q in b]);tt=np.concatenate([b[0].t,b[1].t+len(b[0].p)])
for y in (.15,.17,.19,.2,.21,.22,.24,.26,.3,.9,.93,.95,.965,.98):
    c=wb.slice_at(P,tt,y);d=wb.slice_at(B.p,B.t,y) if y>.16 else None;s=wb.slice_at(S.p,S.t,y) if y<.238 else None
    r=lambda c:None if c is None or not len(c) else ([int(v*1000) for v in ((c[c[:,0]>0].min(0)[0],c[:,0].max(),c[abs(c[:,0])<.2,1].min(),c[abs(c[:,0])<.2,1].max()))])
    print(y,'ciało',r(c[abs(c[:,0])<.2]),'spodnie',r(d),'but',r(s))
