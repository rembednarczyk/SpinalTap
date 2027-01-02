import sys;sys.path.insert(0,'.')
from lib import *
import bodylines as bl
d,(kind,P,N,J,W,T,UV)=pickle.load(open('stan.pkl','rb'))
q=P[(P[:,0]>.6)&(P[:,1]>1.15)]
for a,b in((.60,.62),(.62,.64),(.64,.66),(.66,.68),(.68,.70),(.70,.72)):
    s=q[(q[:,0]>a)&(q[:,0]<b)]
    lines=np.stack([np.interp(s[:,0],*np.transpose(l)) for l in(bl.FIRST,bl.SECOND,bl.THIRD,bl.LAST)]);k=np.abs(s[:,2]-lines).argmin(0)
    print(a,[(i,int((k==i).sum()),*(np.round(1000*np.r_[s[k==i][:,1].min(),s[k==i][:,1].max(),s[k==i][:,2].min(),s[k==i][:,2].max()])).astype(int)) if (k==i).any() else None for i in range(4)])
print('kciuk',len(q[q[:,2]<-.062]),q[q[:,2]<-.062].min(0) if (q[:,2]<-.062).any() else '')
