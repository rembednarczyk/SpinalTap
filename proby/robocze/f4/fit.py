import sys; S='/tmp/claude-0/s/999399459739/scratchpad'; av=sys.argv[1:]; sys.argv=[sys.argv[0],'1','x','y']
sys.path.insert(0,S+'/f4'); import miara; from miara import *
from scipy.optimize import minimize
plik=S+'/e3f3/mori/n8.vrm'; a.plik=plik
W=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]])
P,b=load('rec','1'); t=b.t[b.layer=='spodnie']
def local(clip,f,side):
    B=P[clip][f]; q,flip=b.posed(B); q=q*[1,1,flip]; k=b.names.index(f'J_Bip_{side}_UpperLeg'); M=np.array(B[f'J_Bip_{side}_UpperLeg']).reshape(4,4)
    X=np.concatenate([np.einsum('c,ncx->nx',w,q[t]) for w in W]); R=np.concatenate([np.einsum('c,ncx->nx',w,b.p[t]) for w in W])
    L=(X-M[3,:3])@np.linalg.inv(M[:3,:3]); own=(R[:,0]*(1 if side=='L' else -1)*np.sign(b.p[:,0][0]*0+ (1 if True else 1))) 
    return L,R
def knee(side):
    return -b.binds[b.names.index(f'J_Bip_{side}_LowerLeg')][3,:3]+b.binds[b.names.index(f'J_Bip_{side}_UpperLeg')][3,:3]
def pts(clip,f,side):
    L,R=local(clip,f,side); hip=-b.binds[b.names.index(f'J_Bip_{side}_UpperLeg')][3,:3]; K=knee(side); s=L[:,1]/K[1]
    m=(np.sign(R[:,0])==np.sign(hip[0]))&(s>.1)&(s<1)&(L[:,2]<.02)&(R[:,1]<hip[1]+.02); return L[m],K
if __name__=='__main__':
  for name,ps in (('zgiete',[('kucanie',60,'L'),('siad',60,'L')]),('siad',[('siad',60,'L')]),('kuc',[('kucanie',60,'L')]),('siadR',[('siad',60,'R')]),('proste',[('stanie',5,'R')]),('proste bieg tyl',[('bieg',10,'R')]),('bieg przod',[('bieg',10,'L')])):
    Q=[pts(*p) for p in ps]; X=np.concatenate([q[0] for q in Q]); K=Q[0][1]
    def e(v,X=X):
        A=np.array([v[0],0,v[1]]); B=K+[v[2],0,v[3]]; w=B-A; s=np.clip((X-A)@w/(w@w),0,1); return np.linalg.norm(X-A-s[:,None]*w,axis=1)-(v[4]+(v[5]-v[4])*s)
    r=minimize(lambda v:(np.where(e(v)>0,4,1)*np.minimum(e(v)**2,.03**2)).sum()*1e3,[0,.01,0,.01,.08,.08],method='Nelder-Mead',options=dict(maxiter=4000,maxfev=4000,xatol=1e-5,fatol=1e-5))
    ee=e(r.x)*1000; print(name,len(X),'przes x,z biodro/kolano, promienie mm',np.round(r.x*1000,1),'blad mm p5 %.1f p50 %.1f p95 %.1f max %.1f'%(*np.percentile(ee,[5,50,95]),ee.max()))
