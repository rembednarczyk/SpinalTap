from glbstat import *
import itertools
B={}
for f in sorted(x for x in os.listdir(R) if x.endswith('.vrm')):
    j,bn=load(f);c={}
    for m in j['meshes']:
        for p in m['primitives']:
            n=j['materials'][p['material']]['name']
            for k in ('Body_00_SKIN','Tops','Bottoms','Onepice','_HAIR','Face_00_SKIN'):
                if k in n:
                    P=acc(j,bn,p['attributes']['POSITION']);I=acc(j,bn,p['indices']).ravel();c.setdefault(k,[]).append(P[np.unique(I)])
    B[f]={k:np.unique(np.concatenate(v).round(5),axis=0) for k,v in c.items()}
def nn(a,b):
    r=[]
    for i in range(0,len(a),500):
        r.append(np.sqrt(((a[i:i+500,None]-b[None])**2).sum(-1).min(1)))
    return np.concatenate(r)
fs=list(B)
for k in ('Body_00_SKIN','Face_00_SKIN','Tops','Bottoms'):
    print('==',k,{f:(len(B[f][k]),'top %.3f'%B[f][k][:,1].max()) for f in fs if k in B[f]})
    for a,b in itertools.combinations([f for f in fs if k in B[f]],2):
        A,C=B[a][k].copy(),B[b][k].copy()
        hb=lambda f:B[f]['Body_00_SKIN'][:,1].max()
        s=hb(a)/hb(b)
        if k=='Face_00_SKIN':
            C=C-C.mean(0)+A.mean(0)
        else: C=C*s
        d=(nn(A,C).mean()+nn(C,A).mean())/2*1000
        print('%s %s %.1f mm (skala %.3f)'%(a,b,d,s if k!='Face_00_SKIN' else 1))
