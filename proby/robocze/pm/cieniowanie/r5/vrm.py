import sys,json,struct
for p in sys.argv[1:]:
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n])
    print('##',p,len(b),g['asset'], g.get('extras'), [e for e in g.get('extensionsUsed',[])])
    for m in g['meshes']:
        for q in m['primitives']:
            mt=g['materials'][q['material']]; pb=mt.get('pbrMetallicRoughness',{})
            print('  ',m.get('name'),'|',mt['name'],'|',mt.get('alphaMode'),mt.get('doubleSided'),pb.get('baseColorTexture',{}).get('index'),[round(x,2) for x in pb.get('baseColorFactor',[])],g['accessors'][q['indices']]['count']//3, mt.get('extras'), 'occ' if 'occlusionTexture' in mt else '')
