exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/dom/p.py').read())
P=cam(K['ceb']);P4=cam(K['ceb304'])
def ok(un,us,a,b,f,pr=False):
    tn=(0.9617,-0.2740);ts=(0.9778,-0.2096)
    l=[296.77+un*tn[0],a,-69.35+un*tn[1],295.94+us*ts[0],b,-91.77+us*ts[1],0,-105.9,77.9]
    q,p=spots(l,f);s,ff=P(q);c,_=P(p);g=c[c[:,2]>1];g=g[np.argsort(g[:,0])]
    at=lambda x:float(np.interp(x,g[:,0],g[:,1]))
    lam=[(x,y,.115*ff/z*1.25) for x,y,z in s if z>0]
    return l,[round(at(x)) for x in(575,600,640,665)],[(round(x),round(y),round(r)) for x,y,r in lam if 400<x<900]
if __name__=='__main__':
    for v in [(0,0,7.43,5.85,1.575),(0,0,7.5,5.5,1.9),(1,0,7.43,5.5,1.575),(-1,0,7.43,5.5,1.575),(0,1,7.43,5.5,1.575),(0,-1,7.43,5.5,1.575),(1,1,7.08,5.5,1.575),(-1,-1,7.08,5.5,1.575)]: print(v,ok(*v)[1:])
