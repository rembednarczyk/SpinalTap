import sys,json,struct,numpy as np
for p in sys.argv[1:]:
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        t={5126:'f4',5123:'u2',5125:'u4',5121:'u1'}[a['componentType']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        return np.frombuffer(B,t,a['count']*k,o).reshape(-1,k)
    print(p, g.get('extensionsUsed'))
    for m in g['meshes']:
        hs=[]
        for q in m['primitives']:
            name=g['materials'][q['material']]['name']
            try: pos=acc(q['attributes']['POSITION'])[np.unique(acc(q['indices']))]
            except Exception as e: print(name,e); continue
            if 'HAIR' in name: hs.append(pos); continue
            if 'Face' in name or 'EYE' in name: print('  ',name[:50],len(pos),pos.min(0).round(3),pos.max(0).round(3))
        if hs: h=np.concatenate(hs); print('   HAIR',len(hs),len(h),h.min(0).round(3),h.max(0).round(3))
