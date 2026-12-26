import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
import pickle
z=np.load(D+'/kroki.npz')
K=['klęk L','klęk P','siad']
P=np.zeros((14,*z['siad/wzor'].shape)); 
for i,k in zip((10,11,12),K): P[i]=z[k+'/wzor']*[-1,1,-1]
np.savez(D+'/wzor/1/kroki.npz',p=P,t=z['fine_t'])
free=pickle.load(open(D+'/who.pkl','rb'))[0][3]==1
for a in sys.argv[1:]:
    pk,n=a.split(':'); b=gc.Ubrany(D+f'/mori/{n}.vrm'); own=ruch.front(b); F=poses(pk,1,n,'kroki'); r=[]
    for i,k in zip((10,11,12),K):
        off=np.linalg.norm(b.posed(F[i])[0][own]-P[i][:208],axis=1)[free]*100; r.append(f'{k}: polowa {np.median(off):.1f} najw {off.max():.1f}; rabek {ruch.corner(b.posed(F[i])[0][ruch.hem(b)]):.0f}')
    print(n,r)
