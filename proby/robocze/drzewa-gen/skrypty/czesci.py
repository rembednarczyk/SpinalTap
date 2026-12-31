import json,struct,glob
for i in range(5):
    b=open(f'/tmp/claude-0/s/999399459739/scratchpad/drzewa-gen/modele/lod/maple_autumn_s31677/lod{i}.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n])
    for m in g['meshes']:
        for p in m['primitives']:
            a=p['attributes']; print(i,g['materials'][p['material']]['name'],g['accessors'][p['indices']]['count']//3,g['accessors'][a['POSITION']]['count'],{k:(g['accessors'][v]['type'],g['accessors'][v]['componentType'],g['accessors'][v].get('normalized')) for k,v in a.items()} if i in(2,) else '')
