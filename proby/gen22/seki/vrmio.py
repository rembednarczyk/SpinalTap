"""Odczyt i zapis VRM 0.x: tablice akcesorów, obrazy, przepakowanie bufora. Wczytanie do rendererów arkuszy."""
import json,struct,io,copy,sys
sys.path.insert(0,'../glowa')
import numpy as np
from PIL import Image
import lib
from gbr import Part,Mat
SRC='/home/user/SpinalTap/packages/app/public/models/seki.vrm'
class V:
    def __init__(s,path=SRC):
        lib.P=path;s.J,A=lib.load();b=open(path,'rb').read();n,=struct.unpack_from('<I',b,12);o=20+n+8;s.A=[A(i) for i in range(len(s.J['accessors']))];s.I=[]
        for im in s.J['images']: v=s.J['bufferViews'][im['bufferView']];q=o+v.get('byteOffset',0);s.I.append(b[q:q+v['byteLength']])
        N=s.J['nodes'];s.par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    def img(s,i): return Image.open(io.BytesIO(s.I[i])).convert('RGBA')
    def setimg(s,i,im): b=io.BytesIO();im.save(b,'PNG',optimize=True);s.I[i]=b.getvalue();s.J['images'][i]['mimeType']='image/png'
    def add(s,a,typ,**k):
        ct={'f':5126,'u2':5123,'u4':5125}[a.dtype.str[1:] if a.dtype.kind!='f' else 'f'];s.A.append(a);d=dict(componentType=ct,count=len(a),type=typ,**k)
        if typ=='VEC3': d.update(min=[float(x) for x in a.min(0)],max=[float(x) for x in a.max(0)])
        s.J['accessors'].append(d);return len(s.A)-1
    def wpos(s,i):
        v=np.zeros(3)
        while i is not None: v+=s.J['nodes'][i].get('translation',[0,0,0]);i=s.par.get(i)
        return v
    def move(s,new):
        """new: {węzeł: nowe położenie w świecie}; przelicza przesunięcia i macierze odwrotne (węzły bez obrotów)."""
        W={i:s.wpos(i) for i in range(len(s.J['nodes']))};W2={**W,**new}
        for i in range(len(W)):
            p=s.par.get(i)
            if i in new or p in new: s.J['nodes'][i]['translation']=[float(x) for x in W2[i]-(W2[p] if p is not None else 0)]
        for sk in s.J['skins']:
            M=s.A[sk['inverseBindMatrices']].copy().reshape(-1,16)
            for k,j in enumerate(sk['joints']):
                if j in new: M[k,12:15]=-W2[j]
            s.A[sk['inverseBindMatrices']]=M
    def mat(s,name): return next(i for i,m in enumerate(s.J['materials']) if name in m['name'])
    def tex(s,m): return s.J['textures'][s.J['materials'][m]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    def prune(s):
        """Usuwa nieużywane materiały i ich obrazy."""
        J=s.J;use=sorted({q['material'] for m in J['meshes'] for q in m['primitives']});r={a:i for i,a in enumerate(use)}
        for m in J['meshes']:
            for q in m['primitives']: q['material']=r[q['material']]
        J['materials']=[J['materials'][i] for i in use];mp=J['extensions']['VRM']['materialProperties'];J['extensions']['VRM']['materialProperties']=[mp[i] for i in use]
        t=set();
        def walk(o):
            if isinstance(o,dict):
                for k,v in o.items():
                    if k.endswith('Texture') and isinstance(v,dict) and 'index' in v:t.add(v['index'])
                    else: walk(v)
            elif isinstance(o,list): [walk(v) for v in o]
        walk(J['materials']);[t.update(p.get('textureProperties',{}).values()) for p in J['extensions']['VRM']['materialProperties']];t.add(J['extensions']['VRM']['meta'].get('texture',0));px=Image.new('RGB',(2,2),(255,255,255))
        for i,x in enumerate(J['textures']):
            if i not in t: s.setimg(x['source'],px)
    def save(s,path):
        J=copy.deepcopy(s.J);use=set()
        for m in J['meshes']:
            for q in m['primitives']: use|=set(q['attributes'].values())|{q['indices']}|{v for t in q.get('targets',[]) for v in t.values()}
        use|={k['inverseBindMatrices'] for k in J['skins']};use=sorted(use);r={a:i for i,a in enumerate(use)};bv=[];B=bytearray();acc=[]
        def put(b):
            while len(B)%4:B.append(0)
            bv.append(dict(buffer=0,byteOffset=len(B),byteLength=len(b)));B.extend(b);return len(bv)-1
        for a in use: d={k:v for k,v in J['accessors'][a].items() if k not in('bufferView','byteOffset','sparse')};d['bufferView']=put(np.ascontiguousarray(s.A[a]).tobytes());d['count']=len(s.A[a]) if d['type']!='SCALAR' else s.A[a].size;acc.append(d)
        for m in J['meshes']:
            for q in m['primitives']:
                q['attributes']={k:r[v] for k,v in q['attributes'].items()};q['indices']=r[q['indices']]
                if 'targets' in q:q['targets']=[{k:r[v] for k,v in t.items()} for t in q['targets']]
        for k in J['skins']:k['inverseBindMatrices']=r[k['inverseBindMatrices']]
        for i,im in enumerate(J['images']):im['bufferView']=put(s.I[i])
        while len(B)%4:B.append(0)
        J['accessors']=acc;J['bufferViews']=bv;J['buffers']=[dict(byteLength=len(B))];j=json.dumps(J,ensure_ascii=False,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
        open(path,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+B)
ORD=['EyeIris','EyeHighlight','Eyeline','Brow','Eyelash']
def parts(path,morph=None,over={},ymin=1.0,xmax=.30,lash=True):
    """morph: {indeks:waga}; over: {fragment nazwy materiału: dict(tex,bias,...)} dla cieniowania arkuszowego."""
    v=V(path);J,A=v.J,v.A;op=[];tr=[];cache={}
    for m in J['meshes']:
        for q in m['primitives']:
            P=A[q['attributes']['POSITION']].astype(np.float32).copy();N=A[q['attributes']['NORMAL']];U=A[q['attributes']['TEXCOORD_0']];mm=J['materials'][q['material']];nm=mm['name'];T=A[q['indices']].reshape(-1,3).astype(np.int32)
            for k,w in (morph or {}).items():
                if 'targets' in q: P=P+w*A[q['targets'][k]['POSITION']]
            if 'EyeExtra' in nm: continue
            T=T[(P[T][:,:,1]>ymin).all(1)&(np.abs(P[T][:,:,0])<xmax).all(1)]
            if not len(T): continue
            si=v.tex(q['material']);c=mm['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1])[:3];kind='hair' if 'HAIR' in nm else 'skin' if 'SKIN' in nm else 'cloth';g=1 if 'SKIN' in nm or 'Mouth' in nm or 'EYE' in nm else 2 if 'HAIR' in nm else 3
            u,i=np.unique(T,return_inverse=True);a=(P[u],N[u],U[u],i.reshape(-1,3));ov=next((o for k,o in over.items() if k in nm),{});tx=ov.get('tex')
            if tx is None: tx=cache.setdefault(si,np.asarray(v.img(si)))
            k=[j for j,w in enumerate(ORD) if w in nm]
            if k: tr.append((k[0],Part(nm,*a,Mat(tx,c,alpha=True,zb=.0015+.0006*k[0]))));continue
            fl='EYE' in nm or 'Mouth' in nm
            op.append(Part(nm,*a,Mat(tx,c,kind=ov.get('kind',kind),grp=g,ink=0 if fl else ov.get('ink',1),mask='HAIR' in nm or 'CLOTH' in nm,unlit=.85 if fl else 0,cast=not fl,recv=ov.get('recv',True) and not fl,bias=ov.get('bias'))))
    return op+[p for _,p in sorted(tr,key=lambda t:t[0])]
