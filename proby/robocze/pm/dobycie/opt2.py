from opt import *
np.set_printoptions(precision=1,suppress=True)
import opt
def go(n,fm,tw,tol=.035,up=False):
    re,T,S,C,G=setup(n); A=np.array([0,0,0]); R=rot([0,1,0],-np.radians(tw)); ctx=(re,T,R@S,R@C,G)
    r=differential_evolution(ev,[(0,np.radians(fm)+1e-6),(-.2,.3),(G[0]-.03,G[0]+.2),(G[1]-.08,G[1]+.2),(G[2]+.07,G[2]+.26),(-1.5,1.5),(-1,1),(-1,1),(-1,1)],args=(ctx,False,tol),seed=2,maxiter=500,popsize=14,tol=1e-7)
    i=ev(r.x,ctx,True,tol)[1];print(n,'obojczyk',fm,'skret',tw,'tol',tol,'|',' '.join(f'{k}={v:.1f}' if np.isscalar(v) else f'{k}={v}' for k,v in i.items()),flush=True)
for n in sys.argv[1:]:
    for fm,tw,tol in((0,0,.035),(25,0,.035),(35,0,.035),(30,12,.035),(30,20,.035)): go(n,fm,tw,tol)
