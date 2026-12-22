import sys;_a=sys.argv;sys.argv=['x'];exec(open('rozc.py').read().split('for n in A:')[0]);from kroj_po import *;import kroj_po as K
g=globals()['G'] if 0 else None
from g import G as GG
g=GG('ok.vrm');t=g.find('Tops')[0];T=t['T'];Q0=t['P'];E=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0);l0=np.linalg.norm(Q0[E[:,0]]-Q0[E[:,1]],axis=1);w=l0>.004
W0=np.zeros((len(Q0),base()['W'].shape[1]),np.float32)
for k in range(4): np.add.at(W0,(np.arange(len(Q0)),t['J'][:,k]),t['W'][:,k])
raw=K.weights(Q0)
def pach(P,W,r,x0,x1,x2,x3,y0,y1,y2,y3,m=48):
    ax=np.abs(P[:,0]);a=ss(x0,x1,ax)*(1-ss(x2,x3,ax))*ss(y0,y1,P[:,1])*(1-ss(y2,y3,P[:,1]));k=np.nonzero(a>0)[0];Dd=np.random.default_rng(9).normal(size=(m,3));Dd/=np.linalg.norm(Dd,axis=1,keepdims=True);Dd*=r*np.cbrt(np.linspace(.05,1,m))[:,None];o=sum(K.weights(P[k]+d) for d in Dd)/m;W=W.copy();W[k]=W[k]*(1-a[k,None])+o*a[k,None];return W
def test(nm,W):
    k=np.argsort(-W,1)[:,:4];v=np.take_along_axis(W,k,1);v[v<.01]=0;v/=v.sum(1,keepdims=True);q={**t,'J':k,'W':v};o=[]
    for n,ps in P.items(): Q=g.skin(q,ps);z=(np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1)/np.maximum(l0,1e-9))[w];o.append(f'{n} {z.max():.2f}')
    print(nm,' | '.join(o))
test('teraz',W0)
for r in(.034,.042,.050): test(f'r{r}',pach(Q0,W0,r,.095,.115,.175,.215,1.10,1.13,1.215,1.25))
for r in(.042,.050): test(f'szer r{r}',pach(Q0,W0,r,.085,.110,.185,.235,1.08,1.12,1.225,1.26))
