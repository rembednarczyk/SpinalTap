import struct,json,sys,hashlib,io
import numpy as np
def load(f):
    b=open(f,'rb').read(); n=struct.unpack_from('<I',b,12)[0]; return json.loads(b[20:20+n]), b[28+n:]
SZ={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(g,bn,i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; w=SZ[a['componentType']]*NC[a['type']]; st=v.get('byteStride',w); o=v.get('byteOffset',0)+a.get('byteOffset',0)
    return a['componentType'],a['type'],a['count'],b''.join(bn[o+k*st:o+k*st+w] for k in range(a['count']))
def img(g,bn,i):
    v=g['bufferViews'][g['images'][i]['bufferView']]; o=v.get('byteOffset',0); return bn[o:o+v['byteLength']]
for A,B in (('old.vrm','new.vrm'),('oldk.vrm','newk.vrm')):
    a,ab=load(A); b,bb=load(B); print('==',A,B)
    for k in sorted(set(a)|set(b)):
        if k in('accessors','bufferViews','buffers','meshes'): continue
        if a.get(k)!=b.get(k): print('diff top',k, str(a.get(k))[:300],'|',str(b.get(k))[:300])
    print('meshes',[m['name'] for m in a['meshes']],[m['name'] for m in b['meshes']])
    for m,n in zip(a['meshes'],b['meshes']):
        assert len(m['primitives'])==len(n['primitives'])
        for p,q in zip(m['primitives'],n['primitives']):
            assert set(p['attributes'])==set(q['attributes'])
            same=all(acc(a,ab,p['attributes'][k])==acc(b,bb,q['attributes'][k]) for k in p['attributes']) and acc(a,ab,p['indices'])==acc(b,bb,q['indices'])
            t=[all(acc(a,ab,x[k])==acc(b,bb,y[k]) for k in x) for x,y in zip(p.get('targets',[]),q.get('targets',[]))]
            print(m['name'],a['materials'][p['material']]['name'],same,all(t),len(t),{k:v for k,v in p.items() if k not in('attributes','indices','targets')}=={k:v for k,v in q.items() if k not in('attributes','indices','targets')})
    for x,y in zip(a['skins'],b['skins']):
        print('ibm',acc(a,ab,x['inverseBindMatrices'])==acc(b,bb,y['inverseBindMatrices']))
    for i in range(len(a['images'])): print('img',i,a['images'][i].get('name'),hashlib.sha1(img(a,ab,i)).hexdigest()[:8]==hashlib.sha1(img(b,bb,i)).hexdigest()[:8],len(img(b,bb,i)))
    print([ (q['material'],q.get('extras',{}).get('warstwa'),b['accessors'][q['indices']]['count']//3) for q in b['meshes'][-1]['primitives']])
