import json,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
sys.argv=[sys.argv[0]]+sys.argv[1:]
import wz,numpy as np,garmentcheck as gc
O=wz.O
for f in sys.argv[1].split(','):
    b=gc.Ubrany(O+f+'.vrm'); who='kuro' if f[0]=='k' else 'ume'; belt=json.load(open(O+f+'.json'))['pasek_m']; P=next(iter(json.load(open(O+f+'.poz.json')).values()))
    v=np.unique(b.t[(b.layer=='plaszcz')&np.isin(b.piece,('przod_L','plecy_L','przod_R','plecy_R'))]); v=v[b.p[v,1]<belt-.02]
    for c in sys.argv[2].split(','):
        z=np.load(f'{O}wzor8-{who}/{c}.npz')['p']; E=[];W=[]
        for i,fr in enumerate(P[c]):
            m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(fr['J_Bip_C_Hips']).reshape(4,4)); p,fl=b.posed(fr); h=lambda q:np.column_stack([q*[1,1,fl],np.ones(len(q))])@m[:,:3]
            E.append(h(p[v])); W.append(h(z[i]))
        for n,X in (('silnik',E),('wzor',W)):
            j=np.linalg.norm(np.diff(np.array(X),2,axis=0),axis=2)*1000; top=np.argsort(-j.max(1))[:8]
            print(f,c,n,'p99 %.0f max %.0f; najgorsze klatki'%(np.percentile(j,99),j.max()),[(int(k)+1,int(j[k].max()),(np.round(b.p[v[j[k].argmax()]],2).tolist() if n=='silnik' else '')) for k in sorted(top)])
