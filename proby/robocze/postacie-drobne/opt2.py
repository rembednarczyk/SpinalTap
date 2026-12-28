import json,numpy as np,sys
from scipy.optimize import differential_evolution
from scipy.spatial.transform import Rotation as Ro
exec(open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/opt.py').read().split('def loc')[0])
text=np.array([-.46,.42,.78]);text/=np.linalg.norm(text); talk=np.array([-.93,-.35,-.1]);talk/=np.linalg.norm(talk)
# box axes: rows u(width) v(length) n(screen)
base=np.array([[0,0,1],[0,1,0],[-1,0,0.]])
def frame(x): return Ro.from_euler('yzx',x[:3],degrees=True).as_matrix()@base.T   # columns u v n
def sdf(q):
    a=np.abs(q)-H; return np.linalg.norm(np.clip(a,0,None),axis=1)+np.minimum(a.max(1),0)
def score(x,thumbs,detail=False,cs=casts):
    M=frame(x);n=M[:,2]
    tot=max(0,.75-n@text)*150+max(0,.55-n@talk)*150; rep=[]
    for c in cs:
        s=L[c]/64; C=np.array([x[3]*s,50+x[4]*s,x[5]*s]); fi=fingers(c,x[6])
        D={k:sdf((v-C)@M) for k,v in fi.items()}
        pf=max(0,-min(v.min() for v in D.values()))
        tips=[D['R_%s3'%k].min() for k in('Index','Middle','Ring','Little')]
        palm=D['R_Hand'].min(); pn=((fi['R_Hand']-C)@M)[:,2].mean()
        tot+=pf**1.5*2+sum(max(0,g-2) for g in tips)*.25+max(0,palm-2)*.5+max(0,pn+10)*1
        w=[]
        for r,t in thumbs:
            q={k:(v-C)@M for k,v in T[(c,r,t)].items()}; A=np.concatenate(list(q.values()))
            p=max(0,-sdf(A).min()); tip=q['R_Thumb3']; h=tip[:,2].min()-6; off=max(0,abs(tip[:,0].mean())-28)+max(0,abs(tip[:,1].mean())-60)
            tot+=(p**1.5*2+max(0,-h)*1+max(0,h-10)*.15+off*.4)/len(thumbs); w.append('%.1f/%.0f/%.0f'%(p,h,off))
        rep.append('   %s hand pen %.1f tips %s palm %.1f thumb(pen/over/off) %s'%(c,pf,[round(float(t),1) for t in tips],palm,' '.join(w)))
    return (rep,n.round(2),(n@text).round(2),(n@talk).round(2)) if detail else tot
if __name__=='__main__':
    B=[(-30,90),(-90,90),(-45,45),(-70,10),(-130,-10),(-40,70),(0,.8)]
    for name,th in [('clip thumb',[(0,1),(.25,.75),(.5,.75),(.75,.75),(.5,1)]),('text thumb',[(.25,.75),(.5,.75),(.75,.75),(.5,1)]),('r0 t.25',[(0,.25)]),('r0 t0',[(0,0)]),('r0 t.5',[(0,.5)]),('r.25 t.25',[(.25,.25)])]:
        best=min((differential_evolution(score,B,args=(th,),seed=s,maxiter=90,popsize=8,tol=1e-5) for s in(1,2)),key=lambda r:r.fun)
        print(name,round(best.fun,1),best.x.round(2).tolist()); rep=score(best.x,th,True); print(rep[1:]); print('\n'.join(rep[0]),flush=True)
