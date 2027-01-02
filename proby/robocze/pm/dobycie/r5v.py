import numpy as np,json,sys
from vm_a import V,P1,rot
from scipy.optimize import differential_evolution
# r: (right,down,tip,roll,paceDown,paceTip); fist: points round the grip
F=np.array([[x,y,z] for x in(-.05,0,.05) for y in(-.05,0,.045) for z in(-.05,0,.05)])
SK=np.linspace(0,1,8)
def run(v,q,n=21):
    r,d,t,z,p,pt=q; th=np.tan(v['fov']/2); top=[];hand=[];tt=[]; k=np.argmax(P1[:,1])
    for i in range(1,n+1):
        D=i/n; a=(1-D)**p; b=(1-D)**pt
        def pr(P):
            X=P@rot(b*t,0,b*z)+np.array(v['pos'])+np.array([a*r,-a*d,0]); zz=np.maximum(X[:,2],.03)
            return (X[:,0]/(zz*th*v['aspect'])+1)/2,(X[:,1]/(zz*th)+1)/2,X[:,2]>.05
        x,y,ok=pr(P1); ins=ok&(x>=0)&(x<=1)&(y>=0); top.append(min(1,y[ins].max()) if ins.any() else 0.); tt.append((x[k],y[k]))
        x,y,ok=pr(F); hand.append(max(0,y[ok&(x>=0)&(x<=1)].max() if (ok&(x>=0)&(x<=1)).any() else 0))
    return np.array([0]+top),np.array(hand),np.array(tt)
def sumr(q):
    o=[]
    for k,v in V.items():
        top,hand,tt=run(v,q); df=np.diff(top); h=next((i+1 for i,x in enumerate(hand) if x>0.02),99)
        ins=lambda a:0<=a[0]<=1 and 0<=a[1]<=1
        s=max([np.hypot(*(b-a)) for a,b in zip(tt,tt[1:]) if ins(a) and ins(b)]+[0])
        o.append((k,round(100*df.max(),1),round(100*s,1),round(100*df.min(),1),'reka %.2fs'%(h/60),round(100*hand[-1])))
    return o
def cost(q):
    c=0
    for k,v in V.items():
        top,hand,tt=run(v,q); df=np.diff(top)
        ins=lambda a:0<=a[0]<=1 and 0<=a[1]<=1
        s=max([np.hypot(*(b-a)) for a,b in zip(tt,tt[1:]) if ins(a) and ins(b)]+[0])
        # how high hand is at 0.15 s: soft
        r,d,t,z,p,pt=q; a=(1-9/21)**p*d; c+=30*max(0,df.max()-.145)+10*max(0,s-.16)+20*max(0,-df.min()-.005)+5*max(0,top[1]-.1)
        c+=3*max(0,.03-hand[8])*10+max(0,a-.09)*4
    return c+.02*abs(q[3])+.05*abs(q[0]-.3)
if __name__=='__main__':
    print('dzis',*sumr((.3,.8,1.7,0,1.4,1.4)),sep='\n ')
    for b in ([(0,.5),(.3,1.5),(.8,2.4),(-.01,.01),(1,4),(1,4)],[(0,.5),(.3,1.5),(.8,2.6),(-1.3,1.3),(1,4),(1,4)]):
        r=differential_evolution(cost,b,seed=2,maxiter=70,popsize=12,tol=1e-5); print(np.round(r.x,2),round(r.fun,3)); print(*sumr(r.x),sep='\n ')
        for v in V.values(): print('   ',[round(100*x) for x in run(v,r.x)[0]],[round(100*x) for x in run(v,r.x)[1]])
