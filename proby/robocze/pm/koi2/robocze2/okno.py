# które miejsca w poprzek ulicy (z, y) widać z oka: udział wolnych promieni w kratce 1x1 m
import numpy as np, ctypes, sys
L=ctypes.CDLL('./zb.so'); fp=ctypes.POINTER(ctypes.c_float)
G=np.fromfile(f'../robocze/geo-{sys.argv[1]}.f32',np.float32).reshape(-1,10); G=G[~np.isin(G[:,0],[59,50])].ravel().copy(); n=len(G)//10
W,H,st=1600,1000,.0008
for e in [tuple(map(float,a.split(','))) for a in sys.argv[3:]]:
    X=float(sys.argv[2]); dr=1 if e[0]<X else -1; D=abs(X-e[0]); u0=(-84-e[2])/D-W*st/2
    z=np.full(W*H,1e9,np.float32); im=np.zeros(W*H,np.int32)
    L.zbuf(G.ctypes.data_as(fp),ctypes.c_long(n),(ctypes.c_double*3)(*e),ctypes.c_double(dr),W,H,ctypes.c_double(u0),ctypes.c_double(0),ctypes.c_double(st),z.ctypes.data_as(fp),im.ctypes.data_as(ctypes.POINTER(ctypes.c_int32)))
    z=z.reshape(H,W); print('oko',e,'x=',X,'z: -94..-73')
    for y in range(21,8,-1):
        r=[]
        for zz in range(-94,-72):
            a,b=int(((zz-e[2])/D-u0)/st),int(((zz+1-e[2])/D-u0)/st); c,d=int((y-e[1])/D/st),int((y+1-e[1])/D/st)
            q=z[max(c,0):d+1,max(a,0):b+1]; r.append('%3d'%(100*(q>D).mean()) if q.size else ' --')
        print(y,' '.join(r))
