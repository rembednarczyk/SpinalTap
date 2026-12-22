from pomiar2 import *
from scipy.spatial import cKDTree
rg=np.random.default_rng(1)
def pr(m,n):
    P,T=m[2],m[5];A=P[T];ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1);i=rg.choice(len(T),n,p=ar/ar.sum());u=rg.random((n,2));k=u.sum(1)>1;u[k]=1-u[k];a=A[i];return a[:,0]+(a[:,1]-a[:,0])*u[:,:1]+(a[:,2]-a[:,0])*u[:,1:]
_,o=p2.dane(H+'wzor/v1.vrm');_,q=p2.dane(H+'ok.vrm')
m=[x for x in o if 'Shoes' in x[0]][0];n=[x for x in q if 'Shoes' in x[0]][0]
d=cKDTree(pr(m,400000)).query(pr(n,20000))[0]*1000;print('buty: odległość powierzchni mediana p99 max mm',np.round([np.median(d),np.percentile(d,99),d.max()],2))
