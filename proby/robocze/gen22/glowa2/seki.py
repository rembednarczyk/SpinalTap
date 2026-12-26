"""Wczytanie VRM obsady (Seki, ganger) do rendererów arkuszy."""
import sys,io;sys.path.append('../glowa')
import numpy as np,struct,json
from PIL import Image
import lib
from gbr import *
def vrm(name,tint=None,ymin=1.0,morph=None):
    lib.P=lib.P.rsplit('/',1)[0]+f'/{name}.vrm';J,A=lib.load();b=open(lib.P,'rb').read();n,=struct.unpack_from('<I',b,12);o=20+n+8
    def img(i): v=J['bufferViews'][J['images'][i]['bufferView']];s=o+v.get('byteOffset',0);return Image.open(io.BytesIO(b[s:s+v['byteLength']])).convert('RGBA')
    op=[];tr=[];cache={};order=['EyeIris','EyeHighlight','Eyeline','Brow','Eyelash']
    for mi,m in enumerate(J['meshes']):
        for q in m['primitives']:
            pr=m['primitives'][0] if 'POSITION' in q['attributes'] and q['attributes']['POSITION']==m['primitives'][0]['attributes']['POSITION'] else q
            P=A(q['attributes']['POSITION']).astype(np.float32).copy();N=A(q['attributes']['NORMAL']);U=A(q['attributes']['TEXCOORD_0'])
            if morph is not None and 'targets' in pr: P=P+A(pr['targets'][morph]['POSITION'])
            mm=J['materials'][q['material']];nm=mm['name'];T=A(q['indices']).reshape(-1,3).astype(np.int32)
            if 'EyeExtra' in nm or 'Shoes' in nm: continue
            T=T[(P[T][:,:,1]>ymin).all(1)&(np.abs(P[T][:,:,0])<.30).all(1)]
            if not len(T): continue
            s=J['textures'][mm['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];tx=cache.setdefault(s,np.asarray(img(s)));c=mm['pbrMetallicRoughness']['baseColorFactor'][:3];kind='hair' if 'HAIR' in nm else 'skin' if 'SKIN' in nm else 'cloth';g=1 if 'SKIN' in nm or 'Mouth' in nm or 'EYE' in nm else 2 if 'HAIR' in nm else 3
            u,i=np.unique(T,return_inverse=True);a=(P[u],N[u],U[u],i.reshape(-1,3));k=[j for j,w in enumerate(order) if w in nm]
            if k: tr.append((k[0],Part(nm,*a,Mat(tx,c,alpha=True,zb=.0015+.0006*k[0]))));continue
            op.append(Part(nm,*a,Mat(tx,c,kind=kind,grp=g,ink=0 if 'EYE' in nm or 'Mouth' in nm else 1,mask='HAIR' in nm or 'CLOTH' in nm,unlit=.85 if 'EyeWhite' in nm or 'Mouth' in nm else 0,cast='EYE' not in nm)))
    return op+[p for _,p in sorted(tr,key=lambda t:t[0])]
if __name__=='__main__':
    ims=[]
    for n,y in(('seki',1.47),('ganger',1.612)):
        ps=vrm(n)
        for a in(0,35,90): ims.append(render(ps,a,size=500,ss=2,target=(0,y,-.01)))
        ims.append(render(ps,0,size=500,ss=2,target=(0,y,-.01),game=True))
    sheet(ims,4,D+'baza_vrm.png')
