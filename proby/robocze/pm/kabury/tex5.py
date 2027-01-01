import json,struct,io,glob
from PIL import Image
import numpy as np
M='/home/user/SpinalTap/.claude/worktrees/kabury/packages/app/public/models/'
A={}
for p in sorted(glob.glob(M+'*.vrm')):
    u=p.split('/')[-1]; b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=20+n+8
    for m in j['materials']:
        if 'Bottoms' in m['name']:
            t=m['pbrMetallicRoughness'].get('baseColorTexture'); tx=j['textures'][t['index']]; s=tx.get('source',tx.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))
            bv=j['bufferViews'][j['images'][s]['bufferView']]; o=bn+bv.get('byteOffset',0)
            im=Image.open(io.BytesIO(b[o:o+bv['byteLength']])).convert('RGB'); A[u]=np.asarray(im).astype(float); print(u,im.size,m['name'])
def L(a):
    r=a/255; r=np.where(r<=.04045,r/12.92,((r+.055)/1.055)**2.4); Y=r@np.array([.2126,.7152,.0722]); return np.where(Y>.0089,116*np.cbrt(Y)-16,903.3*Y)
us=[u for u in A if u!='seki.vrm']; N=min(A[u].shape[0] for u in us); S={u:np.asarray(Image.fromarray(A[u].astype('uint8')).resize((N,N),Image.BOX)).astype(float) for u in us}
ls={u:L(S[u]) for u in us}
def loc(a,f):
    o=a.copy()
    for dy in(-1,0,1):
        for dx in(-1,0,1): o=f(o,np.roll(np.roll(a,dy,0),dx,1))
    return o
g=ls['ganger.vrm']; sp=loc(g,np.maximum)-loc(g,np.minimum)
ok=(g>28)&(g<32)&(sp<4); print('kandydaci',ok.sum(), 'N',N)
ys,xs=np.where(ok); R=[]
for y,x in zip(ys,xs): R.append((sp[y,x],(x+.5)/N,(y+.5)/N,{u[:5]:(round(float(ls[u][y,x]),1),S[u][y,x].astype(int).tolist()) for u in us}))
R.sort(key=lambda r:r[0])
for r in R[:10]+R[len(R)//2:len(R)//2+6]: print('%.4f %.4f sp %.1f'%(r[1],r[2],r[0]),r[3])
