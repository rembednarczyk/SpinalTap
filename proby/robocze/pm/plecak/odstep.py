import sys,json,struct,numpy as np
sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/plecak/tools/blender/garments/plecak'); sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/pm/plecak')
import zapis; from plecy import Plecy
W='/home/user/SpinalTap/.claude/worktrees/plecak/packages/app/public/'
b=open(W+'garments/backpack.glb','rb').read(); n=struct.unpack_from('<I',b,12)[0]; g=json.loads(b[20:20+n]); B=b[28+n:]
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; d=np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4',5120:'i1',5122:'<i2'}[a['componentType']])
    o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride') or d.itemsize*k; r=np.frombuffer(B,np.uint8)[o+np.arange(a['count'])[:,None]*s+np.arange(d.itemsize*k)]; return np.frombuffer(r.tobytes(),d).reshape(-1,k)
def krojP(nazwa):
    no=next(x for x in g['nodes'] if x.get('name')==nazwa and 'mesh' in x); p=g['meshes'][no['mesh']]['primitives'][0]; at=p['attributes']; sk=g['skins'][no['skin']]
    im=acc(sk['inverseBindMatrices']).reshape(-1,4,4); return acc(at['POSITION']).astype(float),acc(at['JOINTS_0']).astype(int),acc(at['WEIGHTS_0'])/255.,[g['nodes'][j].get('name') for j in sk['joints']],-im[:,3,:3]
def tr(o):
    t=[q['P'][q['T']] for q in o.prym if not any(s in q['mat'].lower() for s in ('hair','face','eye','brow','mouth','lash'))]; return np.concatenate(t).astype(float)
def z_tyl(T,x,y):
    """Najdalsza w tył powierzchnia ciała (z) nad punktami (x,y); tył to +z albo -z według pliku."""
    a,b_,c=T[:,0],T[:,1],T[:,2]; o=np.full(len(x),np.nan)
    d=(b_[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b_[:,1]-a[:,1])*(c[:,0]-a[:,0]); ok=abs(d)>1e-12; a,b_,c,d=a[ok],b_[ok],c[ok],d[ok]
    for i,(X,Y) in enumerate(zip(x,y)):
        u=((X-a[:,0])*(c[:,1]-a[:,1])-(Y-a[:,1])*(c[:,0]-a[:,0]))/d; v=((b_[:,0]-a[:,0])*(Y-a[:,1])-(b_[:,1]-a[:,1])*(X-a[:,0]))/d; h=(u>=0)&(v>=0)&(u+v<=1)
        if h.any(): o[i]=(a[h,2]+u[h]*(b_[h,2]-a[h,2])+v[h]*(c[h,2]-a[h,2])).max()
    return o
for cialo,kroj in (('civilian','civilian'),('ganger','ganger'),('kaito','kaito'),('base-female','civilian'),('seki','civilian'),('kurosawa','ganger')):
    o=zapis.Osoba(W+'models/'+cialo+'.vrm'); P,J,Wg,N,bind=krojP(kroj+'-L0')
    nb=np.array([o.poz.get(k,bind[i]+(o.poz['J_Bip_C_UpperChest']-bind[N.index('J_Bip_C_UpperChest')])) if k and k.startswith('J_') else [0,0,0] for i,k in enumerate(N)]); Q=P+((nb-bind)[J]*Wg[...,None]).sum(1)
    s=1 if (Q[:,2].mean()>0) else -1; T=tr(o).copy(); T[...,2]*=s; q=Q.copy(); q[:,2]*=s
    # siatka 1 cm w obrysie worka: najbliższy ciału punkt plecaka w oczku wobec ubrania
    sr=abs(q[:,0])<.12; k=np.round(q/.012).astype(int); r={}
    for i in np.where(sr&(q[:,2]>0))[0]: r.setdefault((k[i,0],k[i,1]),[]).append(i)
    ii=np.array([min(v,key=lambda i:q[i,2]) for v in r.values()]); ii=ii[q[ii,2]<np.percentile(q[ii,2],50)]
    d=(q[ii,2]-z_tyl(T,q[ii,0],q[ii,1]))*1000; d=d[~np.isnan(d)]
    print('%-12s krój %-9s odstęp od ubrania, mm: 5%% %.1f  mediana %.1f  95%% %.1f; głębiej niż 3 mm: %d z %d'%(cialo,kroj,*np.percentile(d,[5,50,95]),(d<-3).sum(),len(d)))
