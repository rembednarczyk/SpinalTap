import sys,json,struct,io
from PIL import Image
for f in sys.argv[1:]:
    d=open(f,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]
    print(f,len(d),'json',n,{k:len(v) for k,v in j.items() if isinstance(v,list)}, j.get('extensionsUsed'))
    bv=j['bufferViews']; kinds={}
    A=j['accessors']
    def add(k,i):
        a=A[i]; 
        if 'bufferView' in a: kinds.setdefault(k,set()).add(a['bufferView'])
        if 'sparse' in a:
            for s in('indices','values'): kinds.setdefault(k+'-sp',set()).add(a['sparse'][s]['bufferView'])
    for m in j['meshes']:
        for q in m['primitives']:
            print(' ',m['name'],j['materials'][q['material']]['name'],A[q['attributes']['POSITION']]['count'],A[q['indices']]['count']//3,'targets',len(q.get('targets',[])),list(q['attributes']))
            for k,v in q['attributes'].items(): add(k,v)
            add('idx',q['indices'])
            for t in q.get('targets',[]):
                for k,v in t.items(): add('morph',v)
    for s in j['skins']: add('ibm',s['inverseBindMatrices'])
    print({k:sum(bv[i]['byteLength'] for i in v) for k,v in kinds.items()})
    for i in j['images']:
        v=bv[i['bufferView']]; x=b[v.get('byteOffset',0):][:v['byteLength']]
        try: s=Image.open(io.BytesIO(x)); s=(s.size,s.mode)
        except Exception as e: s='?'
        print(' img',i.get('name'),i['mimeType'],v['byteLength'],s)
    for m in j['materials']: print(' mat',m['name'],m.get('alphaMode'),m.get('doubleSided'),json.dumps(m['pbrMetallicRoughness'])[:150],[k for k in m if 'Texture' in k])
