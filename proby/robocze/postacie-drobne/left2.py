import json,numpy as np
D=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/left.json'))
L=dict(akane=64,ume=53,hina=49)
n=np.array([-.81,.29,.51]);n/=np.linalg.norm(n);u=np.array([.49,.82,.31]);v=np.cross(n,u);v/=np.linalg.norm(v);u=np.cross(v,n)
M=np.stack([u,v,n],1)
for c in L:
    for e in D:
        if e['cast']!=c: continue
        q=(np.array(e['pts'])-np.array([-30,-97,-6.])*L[c]/64-n*7.5)@M
        i=np.where(np.min(np.array([35,70,6])-np.abs(q),1)>0)[0]
        print(c,e['k'],[round(t,2) for t in e['thumb']],'min',q.min(0).round(),'max',q.max(0).round(),'in',len(i),(q[i].mean(0).round() if len(i) else ''))
