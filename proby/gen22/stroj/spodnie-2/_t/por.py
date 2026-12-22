from krawiec import *
a=V(H+'wzor/przed.vrm');b=V(H+'ok.vrm')
print('materiały',[m['name'] for m in a.J['materials']]==[m['name'] for m in b.J['materials']],len(b.J['materials']),[m['name'] for m in b.J['materials']])
hd=[i for i,n in enumerate(b.J['nodes']) if n.get('name')=='J_Bip_C_Head'][0]
for (i,ma),mb in zip(enumerate(a.J['meshes']),b.J['meshes']):
    for q,r in zip(ma['primitives'],mb['primitives']):
        P=a.A[q['attributes']['POSITION']].astype(float);R=b.A[r['attributes']['POSITION']].astype(float);U=np.unique(a.A[q['indices']]);W=np.unique(b.A[r['indices']]);P=P[U];R=R[W]
        from scipy.spatial import cKDTree
        d=cKDTree(R).query(P)[0];nm=a.J['materials'][q['material']]['name'];t=''
        if P.shape==R.shape: 
            m1,m2=P.mean(0),R.mean(0);t=f'skala {np.sqrt(((R-m2)**2).sum()/((P-m1)**2).sum()):.4f}'
        for lo,hi in((0,.3),(.97,1.6)):
            k=(P[:,1]>lo)&(P[:,1]<hi)
            if k.any(): t+=f' | y {lo}-{hi}: p99 {np.percentile(d[k],99)*1000:.2f} max {d[k].max()*1000:.2f} mm'
        print(ma['name'],nm,len(P),len(R),t)
