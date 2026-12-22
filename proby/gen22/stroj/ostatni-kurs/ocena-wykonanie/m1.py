import json,struct,numpy as np,io,sys
from PIL import Image
G='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/'
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
class M:
    def __init__(s,p):
        b=open(p,'rb').read();n,=struct.unpack_from('<I',b,12);s.J=json.loads(b[20:20+n]);s.B=b[28+n:];s.size=len(b)
    def a(s,i):
        A=s.J['accessors'][i];v=s.J['bufferViews'][A['bufferView']];assert 'byteStride' not in v;c=NC[A['type']];x=np.frombuffer(s.B,CT[A['componentType']],A['count']*c,v.get('byteOffset',0)+A.get('byteOffset',0));return x.reshape(-1,c) if c>1 else x
    def prims(s):
        for i,n in enumerate(s.J['nodes']):
            if 'mesh' in n:
                for q in s.J['meshes'][n['mesh']]['primitives']: yield n,s.J['materials'][q['material']]['name'],q
    def img(s,m):
        t=s.J['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];v=s.J['bufferViews'][s.J['images'][t]['bufferView']];o=v.get('byteOffset',0);return Image.open(io.BytesIO(s.B[o:o+v['byteLength']]))
if __name__=='__main__':
  for p in ('seki/blisko-dzis/seki-glowa.vrm','stroj/A_po.vrm','stroj/ostatni-kurs/seki-ostatni-kurs.vrm','stroj/ostatni-kurs/seki-ostatni-kurs-docelowe.vrm','../../../../../home/user/SpinalTap/packages/app/public/models/seki.vrm'):
    m=M(G+p if not p.startswith('..') else '/home/user/SpinalTap/packages/app/public/models/seki.vrm');J=m.J;print('=====',p,m.size,'mat',len(J['materials']),'nodes',len(J['nodes']),'skins',[len(k['joints']) for k in J['skins']]);tot=0
    for n,nm,q in m.prims():
        T=m.a(q['indices']).reshape(-1,3);P=m.a(q['attributes']['POSITION'])[np.unique(T)];W=m.a(q['attributes']['WEIGHTS_0'])[np.unique(T)].astype(float);Jn=m.a(q['attributes']['JOINTS_0'])[np.unique(T)];tot+=len(T)
        N=m.a(q['attributes']['NORMAL'])[np.unique(T)];nl=np.linalg.norm(N,axis=1);A=m.a(q['attributes']['POSITION'])[T].astype(float);ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1)/2
        im=m.img(next(x for x in J['materials'] if x['name']==nm))
        print(f"{nm[-28:]:28} tri {len(T):6} y {P[:,1].min():.4f}..{P[:,1].max():.4f} sumaW {W.sum(1).min():.4f}..{W.sum(1).max():.4f} minW>0 {W[W>0].min():.3f} maxJ {Jn.max()} NaN {np.isnan(P).any()} |N| {nl.min():.3f}..{nl.max():.3f} zerowe trojkaty {(ar<1e-10).sum()} tex {im.size} {im.mode}")
    print('razem',tot)
