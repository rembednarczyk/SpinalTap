import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from vrmio import *
for p in('../po/v1.vrm','../po/v2.vrm'):
    v=V(p);J=v.J;tri=[]
    for q in J['meshes'][2]['primitives']: tri.append(v.A[q['attributes']['POSITION']][v.A[q['indices']].reshape(-1,3)])
    T=np.concatenate(tri)
    for x in(-.04,-.02,0,.02,.04):
        k=(np.abs(T[:,:,0].mean(1)-x)<.012)&(T[:,:,2].mean(1)>.02);print(p,x,'dol wlosow tyl',T[k][:,:,1].min().round(4),'per5',np.percentile(T[k][:,:,1].min(1),[2,10]).round(3))
    S=[]
    for m in J['meshes'][:2]:
        for q in m['primitives']:
            if 'SKIN' in J['materials'][q['material']]['name']: S.append(v.A[q['attributes']['POSITION']][v.A[q['indices']].reshape(-1,3)].mean(1))
    S=np.concatenate(S)
    for y in(1.33,1.35,1.36,1.37,1.38,1.39,1.40,1.42,1.44):
        r=[]
        for x in(-.02,0,.02):
            k=(np.abs(S[:,0]-x)<.012)&(np.abs(S[:,1]-y)<.012)&(S[:,2]>-.01);r.append(S[k][:,2].max().round(3) if k.any() else None)
        print(y,r)
    k=[(i,J['nodes'][n['skin'] if 0 else 0]['name']) for i,n in enumerate([])]
    print([(n['name'],n['mesh'],n.get('skin'),len(J['skins'][n['skin']]['joints'])) for n in J['nodes'] if 'mesh' in n],J['skins'][0]['joints']==J['skins'][1]['joints'])
    cl=[q for q in J['meshes'][1]['primitives'] if 'Tops' in J['materials'][q['material']]['name']][0];P=v.A[cl['attributes']['POSITION']][np.unique(v.A[cl['indices']])];k=(np.abs(P[:,0])<.03)&(P[:,2]>.02);print('kolnierz tyl',P[k][:,1].max())
