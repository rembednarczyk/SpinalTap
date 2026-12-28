import json,numpy as np
D=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/left.json'))
H=np.array([35,70,6.]); L=dict(akane=64,hana=66,ren=72,genzo=83,hina=49,ume=53)
def chk(name,C,M):
    print(name)
    for c in('akane','ume','hina'):
        r=[]
        for e in D:
            if e['cast']!=c: continue
            q=(np.array(e['pts'])-C(L[c]/64))@M; r.append(max(0,np.min(H-np.abs(q),1).max()))
        print('  ',c,'frames in',sum(x>0.3 for x in r),'/',len(r),'max',max(r))
chk('przed',lambda s:np.array([0,-70,30.]),np.eye(3))
n=np.array([-.81,.29,.51]);n/=np.linalg.norm(n);u=np.array([.49,.82,.31]);v=np.cross(n,u);v/=np.linalg.norm(v);u=np.cross(v,n)
chk('po',lambda s:np.array([-30,-97,-6.])*s+n*7.5,np.stack([u,v,n],1))
