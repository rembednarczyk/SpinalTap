from vmopt2 import *
def c2(q):
    r,d,t,z=q[:4]; p=q[5] if len(q)>5 else 1; f=(r,d,t,z,q[4],p); e=max(0,max(run(v,*f)[0][1] for v in V.values())-.02)
    return cost(f)+e+.01*max(0,z)
if __name__=='__main__':
    for name,st,zb in(('s p1 roll0',(0,1e-6),(-.01,.01)),('s p1',(0,1e-6),(-1.2,.2)),('steady p1 roll0',(0,1),(-.01,.01)),('steady p1',(0,1),(-1.2,.2))):
        r=differential_evolution(c2,[(-.1,.5),(.3,1.1),(-.6,1.7),zb,st],seed=1,maxiter=45,popsize=12,tol=1e-4)
        f=(*r.x,1); print(name,np.round(r.x,2),round(r.fun,3),cost(f,True)); [print('   ',[round(100*x) for x in run(v,*f)[0]]) for v in V.values()]
