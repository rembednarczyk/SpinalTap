import sys, json, io
sys.path.insert(0, sys.argv[1]+'/tools/blender/characters')
import numpy as np
from glb import Glb
from PIL import Image
for path in sys.argv[2:]:
    g=Glb(path); t=g.json; n=len(g.bin); print('==',path.split('/')[-1], {k:len(v) for k,v in t.items() if isinstance(v,list)})
    bad=[]
    size={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
    end=0
    for i,v in enumerate(t['bufferViews']):
        o=v.get('byteOffset',0)
        if o+v['byteLength']>n: bad.append(f'view {i} poza buforem')
        if o<end: bad.append(f'view {i} nachodzi')
        end=o+v['byteLength']
    for i,a in enumerate(t['accessors']):
        if 'bufferView' in a:
            v=t['bufferViews'][a['bufferView']]; need=a['count']*size[a['componentType']]*w[a['type']]
            if 'byteStride' not in v and a.get('byteOffset',0)+need>v['byteLength']: bad.append(f'acc {i} poza')
            if (v.get('byteOffset',0)+a.get('byteOffset',0))%size[a['componentType']]: bad.append(f'acc {i} niewyrownany')
    J={i:len(s['joints']) for i,s in enumerate(t['skins'])}
    for m_i,m in enumerate(t['meshes']):
        skin=next(x['skin'] for x in t['nodes'] if x.get('mesh')==m_i)
        for q in m['primitives']:
            A=q['attributes']; p=g.array(A['POSITION']).astype(float); a=t['accessors'][A['POSITION']]
            ix=g.array(q['indices']).ravel().astype(int); name=m['name']+'/'+t['materials'][q['material']]['name'][-26:]
            if ix.max()>=len(p): bad.append(name+' indeks')
            if 'min' in a:
                d=max(np.abs(np.array(a['min'])-p.min(0)).max(),np.abs(np.array(a['max'])-p.max(0)).max())
                if d>1e-5: bad.append(f'{name} min/max {d*1000:.1f} mm')
            else: bad.append(name+' brak min/max')
            nn=g.array(A['NORMAL']).astype(float)[np.unique(ix)]; l=np.linalg.norm(nn,axis=1)
            if np.abs(l-1).max()>1e-3: bad.append(f'{name} normalne {l.min():.4f}..{l.max():.4f}')
            js=[k for k in A if k.startswith('JOINTS')]
            for k in js:
                if g.array(A[k]).max()>=J[skin]: bad.append(name+' kosc poza')
            W=sum(g.array(A[k.replace('JOINTS','WEIGHTS')]).astype(float).sum(1) for k in js)
            if np.abs(W[np.unique(ix)]-1).max()>1e-4: bad.append(f'{name} wagi')
            tri=p[ix.reshape(-1,3)]; ar=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2
            uv=g.array(A['TEXCOORD_0']).astype(float)
            cnt={t['accessors'][x]['count'] for x in A.values()}
            if len(cnt)>1: bad.append(name+' rozne liczby')
            for tg in q.get('targets',()):
                for x in tg.values():
                    if t['accessors'][x]['count']!=len(p): bad.append(name+' morf')
                    try:
                        if not np.isfinite(g.array(x).astype(float)).all(): bad.append(name+' morf nan')
                    except Exception as e: bad.append(name+' morf '+repr(e))
            print(f"  {name:50} tri {len(tri)} zerowe {(ar<1e-10).sum()} max4={max((g.array(A['WEIGHTS_0'])>0).sum(1)) if len(js)==1 else 8} morfy {len(q.get('targets',()))}")
    for i,s in enumerate(t['skins']):
        if t['accessors'][s['inverseBindMatrices']]['count']!=len(s['joints']): bad.append('ibm')
    # inverse bind vs node world
    par={c:i for i,x in enumerate(t['nodes']) for c in x.get('children',())}
    def loc(x):
        M=np.eye(4); 
        if 'matrix' in x: return np.array(x['matrix']).reshape(4,4).T
        a,b,c,d=x.get('rotation',[0,0,0,1]); s=x.get('scale',[1,1,1])
        R=np.array([[1-2*(b*b+c*c),2*(a*b-c*d),2*(a*c+b*d)],[2*(a*b+c*d),1-2*(a*a+c*c),2*(b*c-a*d)],[2*(a*c-b*d),2*(b*c+a*d),1-2*(a*a+b*b)]])
        M[:3,:3]=R*s; M[:3,3]=x.get('translation',[0,0,0]); return M
    def world(i):
        M=loc(t['nodes'][i]); return world(par[i])@M if i in par else M
    e=0
    for s in t['skins']:
        B=g.array(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
        e=max(e,max(np.abs(world(j)@b-np.eye(4)).max() for j,b in zip(s['joints'],B)))
    print('  odwrotne macierze wiazania wobec wezlow, najwieksza odchylka',e)
    nt=len(t['textures']); v=t['extensions']['VRM']
    for m in v['materialProperties']:
        for k,x in m['textureProperties'].items():
            if not 0<=x<nt: bad.append(f"VRM {m['name']} {k} {x}")
    for m,vm in zip(t['materials'],v['materialProperties']):
        a=m['pbrMetallicRoughness'].get('baseColorTexture',{}).get('index'); b=vm['textureProperties'].get('_MainTex')
        if m['name']!=vm['name'] or a!=b: bad.append(f"material {m['name']} {a} != VRM {vm['name']} {b}")
    mem=0
    for im in t['images']:
        b=t['bufferViews'][im['bufferView']]; I=Image.open(io.BytesIO(bytes(g.bin[b.get('byteOffset',0):b.get('byteOffset',0)+b['byteLength']]))); mem+=I.size[0]*I.size[1]*4*4/3; print('  obraz',im.get('name'),I.size)
    print('  tekstury MiB',round(mem/2**20,1),'bufor',n, 'uzywane materialy',len({q['material'] for m in t['meshes'] for q in m['primitives']}),'/',len(t['materials']))
    b=v.get('blendShapeMaster',{}).get('blendShapeGroups',[]); print('  miny',len(b),[ (x['name'],[(y['mesh'],y['index']) for y in x['binds']]) for x in b if x['binds']][:4])
    print('  BLEDY',bad)
