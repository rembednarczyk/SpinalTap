"""GLB z generatora -> pień i gałęzie w kolorze farby + listki jako płaskie romby gry. Uruchom: zamien.py <kat z lodN.glb> <nazwa> <ile listków> <wysokość> <tekstura liści>"""
import json,struct,sys,numpy as np
from PIL import Image
kat,naz,ile,H,wyj=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
rng=np.random.default_rng(7)
def czytaj(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); bn=b[28+n:]
    T={5126:('f4',1),5121:('u1',255),5123:('u2',65535),5125:('u4',1)}; K={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i,norm=False):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t,m=T[a['componentType']]; k=K[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride') or np.dtype(t).itemsize*k
        r=np.lib.stride_tricks.as_strided(np.frombuffer(bn,t,offset=o,count=1),(a['count'],k),(s,np.dtype(t).itemsize)).copy()
        return r/m if norm and m>1 else r
    out={}
    for m in g['meshes']:
        for p in m['primitives']:
            a=p['attributes']; out[g['materials'][p['material']]['name']]=dict(p=acc(a['POSITION']).astype(float),n=acc(a['NORMAL']).astype(float),uv=acc(a['TEXCOORD_0']).astype(float),c=acc(a['COLOR_0'],True),i=acc(p['indices']).reshape(-1,3).astype(int))
    return out
bark=czytaj(f'{kat}/lod3.glb')['trunk_static']; lisc=czytaj(f'{kat}/lod1.glb')
im=np.asarray(Image.open(__import__('glob').glob(f'{kat}/textures/*fol*_alb.*')[0]).convert('RGBA'))/255.; h,w=im.shape[:2]
P=[];N=[];C=[]
for k in('canopy_spray','fringe_mask'):
    q=lisc[k]; t=q['i']; a,b,c=(q['p'][t[:,j]] for j in range(3)); ar=np.linalg.norm(np.cross(b-a,c-a),axis=1); s=rng.choice(len(t),ile*3,p=ar/ar.sum()); u,v=rng.random((2,len(s))); z=u+v>1; u[z]=1-u[z]; v[z]=1-v[z]; l=np.stack([1-u-v,u,v],1)[...,None]
    g=lambda key:(q[key][t[s]]*l).sum(1)
    uv=g('uv'); px=im[np.clip((uv[:,1]%1*h).astype(int),0,h-1),np.clip((uv[:,0]%1*w).astype(int),0,w-1)]
    ok=px[:,3]>.5 if k=='fringe_mask' else np.ones(len(s),bool); P.append(g('p')[ok]);N.append(g('n')[ok]);C.append(px[ok,:3])
P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C); 
# przerzedzenie: listki co najmniej ~0,2 m od siebie
sk=H/max(bark['p'][:,1].max(),P[:,1].max()); o=rng.permutation(len(P)); siatka=set(); wyb=[]
for r in (.24,.16,.1,.05):
    for i in o:
        if len(wyb)>=ile: break
        key=(r,)+tuple((P[i]*sk/r).astype(int))
        if key not in siatka: siatka.add(key); wyb.append(i)
    if len(wyb)>=ile: break
P,N,C=P[wyb]*sk,N[wyb],C[wyb]
sr=P.mean(0); roz=P.std(0)*1.8; e=(P-sr)/roz; gl=np.linalg.norm(e,axis=1); out=e/roz; out/=np.linalg.norm(out,axis=1,keepdims=True); out[:,1]+=.15; out=out*.75+N*.25; out/=np.linalg.norm(out,axis=1,keepdims=True)
# płaskie farby: 5 barw z tekstury (k-średnie), ciemniej w środku korony
K=C[rng.choice(len(C),5,replace=False)]
for _ in range(20):
    d=((C[:,None]-K[None])**2).sum(2).argmin(1); K=np.array([C[d==j].mean(0) if (d==j).any() else K[j] for j in range(5)])
lum=K.mean(1,keepdims=True); K=np.clip(lum+(K-lum)*1.15,0,1); C=K[d]*(.62+.42*np.clip(gl,0,1))[:,None]
r3=lambda a:np.round(a,3).tolist()
json.dump(dict(bark=dict(p=r3((bark['p']*sk).ravel()),n=r3(bark['n'].ravel()),i=bark['i'].ravel().tolist()),leaves=r3(np.concatenate([P,out,C],1).ravel())),open(wyj,'w'),separators=(',',':'))
print(naz,'skala',round(sk,2),'pień',len(bark['i']),'listki',len(P),'razem trójkątów',len(bark['i'])+2*len(P),'szer',round(np.ptp(P[:,0]),1),'barwy',(K*255).astype(int).tolist())
