import numpy as np, json, ctypes, sys, glob
L=ctypes.CDLL('./zb.so'); fp=ctypes.POINTER(ctypes.c_float)
look=sys.argv[1]; eyes=[tuple(map(float,e.split(','))) for e in sys.argv[2:]]
G=np.fromfile(f'../robocze/geo-{look}.f32',np.float32).reshape(-1,10); G=G[~np.isin(G[:,0],[59,50])].ravel().copy(); n=len(G)//10
J=json.load(open('ryba.json')); F=np.fromfile('ryba.f32',np.float32).reshape(len(J['T']),J['n'],3)
W,H,st=1400,1000,.0008
for e in eyes:
    dr=1 if e[0]<315 else -1; u0=(-85-e[2])/abs(312-e[0])-W*st/2; v0=.0
    z=np.full(W*H,1e9,np.float32); im=np.zeros(W*H,np.int32); E=(ctypes.c_double*3)(*e)
    L.zbuf(G.ctypes.data_as(fp),ctypes.c_long(n),E,ctypes.c_double(dr),W,H,ctypes.c_double(u0),ctypes.c_double(v0),ctypes.c_double(st),z.ctypes.data_as(fp),im.ctypes.data_as(ctypes.POINTER(ctypes.c_int32)))
    row=[]
    for (s,t,ap,*nose),P in zip(J['T'],F):
        d=(P[:,0]-e[0])*dr; x=((P[:,2]-e[2])/d-u0)/st; y=((P[:,1]-e[1])/d-v0)/st
        ok=(x>=0)&(x<W)&(y>=0)&(y<H); q=(y[ok].astype(int)*W+x[ok].astype(int)); vis=z[q]>d[ok]
        u,i=np.unique(q,return_index=True); fr=vis[i].mean() if len(i) else 0
        zz=P[ok][vis][:,2]
        # ile metrów w poprzek (z) widac: kosze 0.25 m, w ktorych widac ponad polowe punktow
        k=np.floor(P[ok][:,2]*4).astype(int); b=0
        for c in np.unique(k): b+=.25*(vis[k==c].mean()>.5)
        row.append((t,fr,b,np.ptp(P[:,2]),nose))
    print(look,e); print(' '.join('%.1f:%d%%/%.0f(%.0f)'%(t,fr*100,b,w) for t,fr,b,w,_ in row[::2]))
    s=[t for t,fr,b,w,_ in row if b>=8]; print('  >=8 m w poprzek widoczne: %.2f s'%(len(s)*.25), s[:1],s[-1:])
print(' '.join('%.0f:(%.0f,%.1f,%.0f)'%(t,*nn) for t,_,_,_,nn in row[::4]))
