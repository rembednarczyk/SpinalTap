exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/dom/p.py').read())
for kad,i in (('mural15',None),('ceb',None)):
    P=cam(K[kad])
    for i,l in enumerate(L):
        q,p=spots(l[:9],l[9] if len(l)>9 else .8)
        if l[6] is None: q=q[:0]
        s,_=P(q) if len(q) else (np.zeros((0,3)),0); c,_=P(p)
        ok=(c[:,2]>1)&(c[:,0]>0)&(c[:,0]<1280)&(c[:,1]>0)&(c[:,1]<720)
        if ok.any():
            c=c[ok]; xs=np.linspace(0,len(c)-1,6).astype(int)
            print(kad,i,l[6],'linia',[tuple(c[k,:2].round().astype(int)) for k in xs]); print('    lamp',[(j,round(a),round(b),round(z,1)) for j,(a,b,z) in enumerate(s) if z>0 and -50<a<1330 and -50<b<770])
