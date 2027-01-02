# Orthographic z-buffer: body + one garment; counts pixels whose nearest surface is a garment's back face.
import json,struct,sys,numpy as np
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=b[28+n:]
def acc(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; dt={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); assert v.get('byteStride') in (None,np.dtype(dt).itemsize*c)
    return np.frombuffer(bn,dt,a['count']*c,o).reshape(-1,c)
def mesh(name):
    return np.concatenate([acc(p['attributes']['POSITION'])[acc(p['indices']).ravel().astype(int)].reshape(-1,3,3) for m in j['meshes'] if m['name']==name for p in m['primitives']]).astype(float)
body=mesh('Cialo.baked'); PX=.0015
def view(tri,own,d):
    d=np.array(d,float); d/=np.linalg.norm(d)            # from camera into the scene
    u=np.cross(d,[0,1,0] if abs(d[1])<.9 else [0,0,1]); u/=np.linalg.norm(u); v=np.cross(u,d)
    q=np.stack([tri@u,tri@v,tri@d],-1); lo=q[...,:2].reshape(-1,2).min(0)
    q[...,:2]=(q[...,:2]-lo)/PX; W,H=(q[...,:2].reshape(-1,2).max(0)+2).astype(int)
    z=np.full((W,H),np.inf); who=np.full((W,H),-1)
    nrm=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])@d
    for k,(a,bb,c) in enumerate(q):
        x0,y0=np.ceil(np.minimum(np.minimum(a,bb),c)[:2]).astype(int); x1,y1=np.floor(np.maximum(np.maximum(a,bb),c)[:2]).astype(int)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1),indexing='ij')
        den=(bb[1]-c[1])*(a[0]-c[0])+(c[0]-bb[0])*(a[1]-c[1])
        if abs(den)<1e-9: continue
        l=((bb[1]-c[1])*(X-c[0])+(c[0]-bb[0])*(Y-c[1]))/den; m=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den; r=1-l-m
        D=l*a[2]+m*bb[2]+r*c[2]; s=z[x0:x1+1,y0:y1+1]; ok=(l>=0)&(m>=0)&(r>=0)&(D<s)
        s[ok]=D[ok]; who[x0:x1+1,y0:y1+1][ok]=k
    seen=who[who>=0]; back=(nrm[seen]>0)&own[seen]
    k=seen[back]; cen=tri[k].mean(1)
    return back.sum(),own[seen].sum(),cen
V={'przód':(0,0,1),'tył':(0,0,-1),'bok L':(-1,0,0),'bok P':(1,0,0),'góra':(0,-1,.01),'dół':(0,1,.01),'ukos':(-1,-.3,1),'ukos tył':(1,-.3,-1),'ukos z dołu':(-1,.8,1),'ukos z dołu tył':(1,.8,-1),'ukos z góry':(1,-1,1),'ukos z góry tył':(-1,-1,-1)}
for g in sys.argv[2].split(','):
    t=mesh(g); tri=np.concatenate([body,t]); own=np.arange(len(tri))>=len(body)
    for nm,d in V.items():
        a,n_,c=view(tri,own,d)
        print(f'{g:15} {nm:16} spód {a:6d} z {n_:7d} ({100*a/max(n_,1):.3f} %)', np.round(np.median(c,0),3) if a else '', (np.round(c.min(0),2),np.round(c.max(0),2)) if a else '',flush=True)
