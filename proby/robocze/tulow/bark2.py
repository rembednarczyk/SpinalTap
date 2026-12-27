src=open('/tmp/claude-0/s/999399459739/scratchpad/tulow/bark.py').read().split("    print('==',f")[0]
src+='''
    T=[];S=[];SN=[]
    for m in g['meshes']:
        for p in m['primitives']:
            n=g['materials'][p['material']]['name']
            if 'Tops' in n or 'Onepi' in n: T.append(acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)])
            if 'Body_00_SKIN' in n: ix=acc(p['indices']).reshape(-1,3); S.append(acc(p['attributes']['POSITION'])[ix]); SN.append(acc(p['attributes']['NORMAL'])[ix])
    T=np.concatenate(T).astype(float); S=np.concatenate(S).astype(float); SN=np.concatenate(SN).astype(float)
    J=np.array({'seki':[.109,1.273,.006],'mori':[.109,1.35,.005],'kurosawa':[.148,1.405,-.004]}[f])
    a,e,ff=T[:,0],T[:,1]-T[:,0],T[:,2]-T[:,0]
    def hits(o,d):
        p=np.cross(d,ff); det=(e*p).sum(1); s=o-a; u=(s*p).sum(1)/det; q=np.cross(s,e); v=(q*d).sum(1)/det; t=(ff*q).sum(1)/det
        ok=(u>=0)&(v>=0)&(u+v<=1)&(np.abs(det)>1e-12)&(t>-.012); r=np.sort(t[ok]); return r[0] if len(r) else 9
    c=S.mean(1); near=np.linalg.norm(S-J,axis=2).max(1)<.13; out=[]
    for t,n,m in zip(S[near],SN[near],c[near]):
        h=[hits(v,w) for v,w in zip(t,n)]
        out.append((np.linalg.norm(m-J).round(3),m.round(3).tolist(),[round(float(x),3) for x in h]))
    print(f,'trojkatow',len(out),'niezakryte przy .16:',sum(max(o[2])>.16 for o in out),' przy .3:',sum(max(o[2])>.3 for o in out))
    for o in sorted(out,key=lambda o:o[0]):
        if max(o[2])>.3: print(o)
'''
exec(src)
