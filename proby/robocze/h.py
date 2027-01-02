import sys; sys.argv=['x']
exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g.py').read())
g,B=load('stroj-po.vrm')
def soup(mi,pis):
    return np.concatenate([acc(g,B,pr['attributes']['POSITION'])[acc(g,B,pr['indices']).reshape(-1,3)] for k,pr in enumerate(g['meshes'][mi]['primitives']) if k in pis])
S=soup(3,[0,1])
for q in (1e5,1e4,3e3):
    key={};F=np.array([[key.setdefault(tuple(np.round(x*q).astype(int)),len(key)) for x in t] for t in S])
    F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    c=Counter(tuple(sorted(map(int,e))) for f in F for e in((f[0],f[1]),(f[1],f[2]),(f[2],f[0])))
    inv=np.array(list(key))/q; bd=[e for e,k in c.items() if k==1]
    print(q,'brzeg',len(bd),'nonman',sum(k>2 for k in c.values()),'y',inv[[a for e in bd for a in e]][:,1].min() if bd else None, inv[[a for e in bd for a in e]].max(0) if bd else None)
def width(S,y,xm):
    # intersect tris with plane y
    pts=[]
    for a,b in((0,1),(1,2),(2,0)):
        A,C=S[:,a],S[:,b]; m=(A[:,1]-y)*(C[:,1]-y)<0
        t=((y-A[m,1])/(C[m,1]-A[m,1]))[:,None]; pts.append(A[m]+t*(C[m]-A[m]))
    p=np.concatenate(pts); p=p[abs(p[:,0])<xm]
    return (p[:,0].min(),p[:,0].max(),p[:,2].min(),p[:,2].max()) if len(p) else None
C=soup(1,[0,1,2])
for y in (1.25,1.22,1.2,1.18,1.15,1.1,1.05,1.0,.95,.9,.87,.85,.8,.7,.6,.5,.4,.3,.2,.1):
    f=lambda r: None if r is None else [round(float(v)*1000) for v in r]
    print(y,'cialo',f(width(S,y,.2)),'stroj',f(width(C,y,.2)))
