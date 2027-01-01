import struct,json,sys,numpy as np
src=open('geo.py').read().split("for m in g['meshes']")[0]
for f in sys.argv[1:]:
    sys.argv[1]=f; exec(src)
    for m in g['meshes']:
        if not m['name'].startswith('Face'): continue
        F=[];M=None
        for p in m['primitives']:
            nm=g['materials'][p['material']]['name']; P=acc(p['attributes']['POSITION']); N=acc(p['attributes']['NORMAL']); U=acc(p['attributes']['TEXCOORD_0']); I=acc(p['indices']).ravel()
            if 'Face_00_SKIN' in nm: F.append(I)
            if 'FaceMouth' in nm: M=I
        if M is None: print(f,'brak'); continue
        F=np.concatenate(F); fs=np.unique(F); ms=np.unique(M)
        from scipy.spatial import cKDTree
        d,i=cKDTree(P[fs]).query(P[ms]); ok=d<1e-4; r=fs[i[ok]]
        print(f.split('/')[-1],'usta wierzch',len(ms),'wspolne',ok.sum(),'rim',P[r].min(0).round(4),P[r].max(0).round(4),'uv',U[r].min(0).round(3),U[r].max(0).round(3),'max z',P[ms].min(0).round(3),P[ms].max(0).round(3))
        q=r[np.argsort(P[r][:,0])]; print(P[q][:, :2].round(4).tolist()[:12])
        # skala uv
        T=F.reshape(-1,3); a=P[T]; u=U[T]; A3=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1); A2=abs(np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0])); near=np.linalg.norm(a.mean(1)-P[r].mean(0),axis=1)<.03; print('m na uv',np.sqrt(A3[near].sum()/A2[near].sum()).round(3))
