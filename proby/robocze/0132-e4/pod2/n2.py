exec(open('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod2/nogawka.py').read().split("for c,fr in d.items()")[0])
k=np.flatnonzero(np.linalg.norm(T[0][u]-[.121,.087,.018],axis=1)<.002)
for i in range(8,18):
    b=d['chodzi'][i]; p,q=pose(T,b)[u],pose(B,b); f=-1 if np.linalg.det((binds[names.index('J_Bip_R_Foot')]@np.array(b['J_Bip_R_Foot']).reshape(4,4))[:3,:3])<0 else 1
    s,dd=sgn(p[k],q,B[3],f); j=np.linalg.norm(q-p[k][0],axis=1).argmin(); print(i,s.round(4),dd.round(4),'najblizszy punkt buta w pliku',B[0][j].round(3),'punkt',p[k][0].round(3),'but tam',q[j].round(3))
