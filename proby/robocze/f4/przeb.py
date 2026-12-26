import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4'); from szyb import *
B=Baza(); n,w,clips=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
for c in clips:
    ms,flip,hips,go,wz,leg,pn=B.frames(w)[c]; G=json.load(open(f'wyn/{n}/{w}.json')); 
    # powtorz polozenia
    B2=B; ix=[B.b.names.index(q) for q in G['joints']]; ms=ms.copy(); g=G['clips'][c]; root=np.array([q['root'] for q in g]).reshape(-1,4,4).copy(); root[:,3,0]-=go[:,0]; root[:,3,2]-=go[:,1]
    m=np.einsum('fjab,fbc->fjac',np.array([q['m'] for q in g]).reshape(len(g),-1,4,4),root); ms[:,ix]=np.einsum('jab,fjbc->fjac',B.b.binds[ix],m)
    X=np.einsum('ij,fijk->fik',B.w,np.einsum('ik,fijkl->fijl',B.h,ms[:,B.j]))[:,:,:3]*[1,1,flip]; Y=X[:,B.io]
    H=np.zeros((12,13),int); fr=[]
    for k,(q,p) in enumerate(zip(Y,pn)):
        h=q.reshape(16,13,3)[4:]; du=np.gradient(h,axis=1); dv=np.gradient(h,axis=0); nn=-np.cross(du,dv); nn/=np.linalg.norm(nn,axis=2,keepdims=True)+1e-12
        d,i=cKDTree(h.reshape(-1,3)).query(p,distance_upper_bound=.04); ok=np.isfinite(d); e=((p[ok]-h.reshape(-1,3)[i[ok]])*nn.reshape(-1,3)[i[ok]]).sum(1); lat=np.sqrt(np.maximum(d[ok]**2-e**2,0)); z=(e>-.001)&(lat<.012)
        np.add.at(H.reshape(-1),i[ok][z],1); fr.append(int(z.sum()))
    print(n,w,c,'klatki',fr); print('wiersze 4-15, kolumny 0-12'); print(H)
