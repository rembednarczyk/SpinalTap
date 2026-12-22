import sys;from krawiec import *
for f in sys.argv[1:]:
    v=V(H+f)
    for q in v.J['meshes'][1]['primitives']:
        n=v.J['materials'][q['material']]['name']
        if 'Bottoms' not in n and 'Accessory' not in n: continue
        P=v.A[q['attributes']['POSITION']].astype(float);N=v.A[q['attributes']['NORMAL']].astype(float);print(f,n)
        for y in (.98,.96,.94,.92,.90,.88,.86,.84,.82):
            r=[]
            for x in (0,.01,.02,.03,.04,.06,.08,.10):
                k=(np.abs(P[:,1]-y)<.008)&(np.abs(np.abs(P[:,0])-x)<.006)&(P[:,2]>.03)
                r.append(f'{P[k,2].max()*1000:4.0f}/{(np.sign(P[k,0]+1e-9)*N[k,0]).mean():5.2f}' if k.any() else '   -')
            print(y,*r)
