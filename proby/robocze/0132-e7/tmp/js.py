import json,struct,sys
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    print(f,j.get('extensionsUsed'),j.get('extensionsRequired'),'extras',str(j.get('extras'))[:200])
    print(json.dumps(j.get('images'))[:600]); print(json.dumps(j.get('textures'))[:500])
    for m in j['materials']: print(m['name'],m.get('alphaMode'),json.dumps(m)[:260])
    for no in j['nodes']:
        if 'mesh' in no: 
            me=j['meshes'][no['mesh']]; print(no['name'],[ (p['material'],list(p['attributes'])[:9],[t for t in p.get('targets',[])] and len(p['targets'])) for p in me['primitives']])
