import json,numpy as np,sys
from scipy.optimize import differential_evolution
def load(n,kat='t0'):
    d=json.load(open(f'{kat}/{n}.json')); o=next(o for o in d['out'] if 'dump' in o); return d['reach'],o
class Part:
    def __init__(s,p): s.o,s.x,s.y,s.z=[np.array(p[k]) for k in('o','x','y','z')]; s.r=np.array(p['r']).reshape(p['n'],48); s.lo=p['lo'];s.n=p['n']
    def depth(s,P):
        D=P-s.o; h=np.clip((D@s.y-s.lo)/.02,0,s.n-1.001); X,Z=D@s.x,D@s.z; g=(np.arctan2(Z,X)/2/np.pi*48)%48
        h0=h.astype(int);g0=g.astype(int)%48;fh=h-h0;fg=g-np.floor(g);h1=h0+1;g1=(g0+1)%48;r=s.r
        R=r[h0,g0]*(1-fg)*(1-fh)+r[h0,g1]*fg*(1-fh)+r[h1,g0]*(1-fg)*fh+r[h1,g1]*fg*fh
        return R-np.hypot(X,Z)
def setup(n):
    re,o=load(n); T=Part(o['dump']['tulow']); return re,T,np.array(o['sh']),np.array(o['cl']),np.array(o['stowedMelee']['at'])
def rot(ax,a):
    ax=np.array(ax)/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def solve(re,S,W,phi):
    u,f=re['u'],re['f']; d=W-S;L=np.linalg.norm(d)
    if L>u+f-.001: return None
    d/=L;a=(u*u-f*f+L*L)/2/L;out=np.sqrt(max(0,u*u-a*a)); p=np.array([0,0,1.])-d*d[2];p/=np.linalg.norm(p);q=np.cross(d,p); return S+d*a+out*(np.cos(phi)*p+np.sin(phi)*q)
def ev(v,ctx,full=False,tol=.035):
    re,T,S,C,G=ctx; f,e,wx,wy,wz,phi,hx,hy,hz=v
    S1=C+rot([0,0,1],e)@rot([0,1,0],-f)@(S-C); W=np.array([wx,wy,wz]);E=solve(re,S1,W,phi)
    if E is None: return 10+np.linalg.norm(W-S1)
    h=np.array([hx,hy,hz]);h/=np.linalg.norm(h)+1e-9;F=W+h*.095
    miss=np.linalg.norm(F-G); fd=(W-E)/re['f']; bend=np.arccos(np.clip(fd@h,-1,1))
    t=np.linspace(0,1,9)[:,None]; fo=(T.depth(E+(W-E)*t)+np.linspace(.038,.026,9)).max(); up=(T.depth(S1+(E-S1)*np.linspace(.6,1,5)[:,None])+.042).max(); ha=(T.depth(W+(F-W)*t[:5])+.02).max()
    pen=max(0,fo-.01)*2+max(0,ha-.01)*2+max(0,up-.02)
    c=pen+5*max(0,miss-tol)+.2*max(0,bend-1.0)+.002*abs(e)+.001*f
    return (c,dict(fo=fo*100,up=up*100,ha=ha*100,miss=miss*100,bend=np.degrees(bend),S=S1*100,E=E*100,W=W*100,F=F*100,f=np.degrees(f),e=np.degrees(e))) if full else c
if __name__=='__main__':
    np.set_printoptions(precision=1,suppress=True)
    for n in sys.argv[2:]:
        ctx=setup(n);G=ctx[4]
        for fm in map(float,sys.argv[1].split(',')):
            r=differential_evolution(ev,[(0,np.radians(fm)+1e-6),(-.15,.3),(G[0]-.03,G[0]+.2),(G[1]-.08,G[1]+.15),(G[2],G[2]+.22),(-3.1,3.1),(-1,1),(-1,1),(-1,1)],args=(ctx,),seed=1,maxiter=400,popsize=12,tol=1e-6)
            i=ev(r.x,ctx,True)[1];print(n,fm,'grip',G*100,' '.join(f'{k}={v:.1f}' if np.isscalar(v) else f'{k}={v}' for k,v in i.items()))
