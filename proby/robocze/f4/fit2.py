import sys; S='/tmp/claude-0/s/999399459739/scratchpad'
sys.path.insert(0,S+'/f4'); import fit; from fit import *
def P2(who,clip,f,side):
    global P
    fit.P=PP[who]; b=fit.b; B=fit.P[clip][f]; q,flip=b.posed(B); q=q*[1,1,flip]; M=np.array(B[f'J_Bip_{side}_UpperLeg']).reshape(4,4); H=np.array(B['J_Bip_C_Hips']).reshape(4,4)
    X=np.concatenate([np.einsum('c,ncx->nx',w,q[t]) for w in W]); R=np.concatenate([np.einsum('c,ncx->nx',w,b.p[t]) for w in W])
    L=(X-M[3,:3])@np.linalg.inv(M[:3,:3]); K=knee(side); hip=-b.binds[b.names.index(f'J_Bip_{side}_UpperLeg')][3,:3]
    up=M[:3,:3]@np.array([0,1,0]); up=up-K*(up@K)/(K@K); up/=np.linalg.norm(up)
    s=L@K/(K@K); r=L-s[:,None]*K; hgt=r@up
    m=(np.sign(R[:,0])==np.sign(hip[0]))&(s>.12)&(s<1)&(R[:,1]<hip[1]+.02)&(hgt>-.005)
    return L[m]*[np.sign(hip[0]),1,1],K*[np.sign(hip[0]),1,1],up*[np.sign(hip[0]),1,1]
PP={w:load('rec',w)[0] for w in '12345'}
def e(v,X,K):
    A=np.array([v[0],0,v[1]]); B=K+[v[2],0,v[3]]; w=B-A; s=np.clip((X-A)@w/(w@w),0,1); return np.linalg.norm(X-A-s[:,None]*w,axis=1)-(v[4]+(v[5]-v[4])*s)
def go(name,ps):
    Q=[P2(*p) for p in ps]; X=np.concatenate([q[0] for q in Q]); K=Q[0][1]
    r=minimize(lambda v:(np.where(e(v,X,K)>0,3,1)*np.minimum(e(v,X,K)**2,.03**2)).sum()*1e3,[0,.01,0,.01,.08,.08],method='Nelder-Mead',options=dict(maxiter=6000,maxfev=6000,xatol=1e-5,fatol=1e-5))
    ee=e(r.x,X,K)*1000; print(name,len(X),'gora lokalnie',[np.round(q[2],2).tolist() for q in Q][:3],'\n   ',np.round(r.x*1000,1),'blad mm p5 %.1f p50 %.1f p95 %.1f max %.1f'%(*np.percentile(ee,[5,50,95]),ee.max()),flush=True); return r.x
if __name__=='__main__':
  go('kucanie 1',[('1','kucanie',60,'L')]); go('kuc 1-5',[(w,'kucanie',60,'L') for w in '12345']); go('siad',[(w,'siad',60,s) for w in '12' for s in 'LR'])
  go('oba',[(w,'siad',60,s) for w in '12' for s in 'LR']+[(w,'kucanie',60,'L') for w in '12345'])
  go('kuc 20',[(w,'kucanie',20,'L') for w in '12'])
