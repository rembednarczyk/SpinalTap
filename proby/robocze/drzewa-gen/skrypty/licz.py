import json,struct,sys
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); tr=0; vt=0; mats=set()
    for m in g['meshes']:
        for p in m['primitives']:
            tr+=g['accessors'][p['indices']]['count']//3; vt+=g['accessors'][p['attributes']['POSITION']]['count']; mats.add(p.get('material'))
    pos=[g['accessors'][p['attributes']['POSITION']] for m in g['meshes'] for p in m['primitives']]
    print(f.split('/')[-1],'trójkąty',tr,'wierzch.',vt,'części',sum(len(m['primitives']) for m in g['meshes']),'mat',[(m.get('name'),m.get('alphaMode'),m.get('doubleSided')) for m in g['materials']],'wys',round(max(a['max'][1] for a in pos)-min(a['min'][1] for a in pos),1),'szer',round(max(a['max'][0] for a in pos)-min(a['min'][0] for a in pos),1),'kB',len(b)//1024,'ext',g.get('extensionsUsed'),'asset',g['asset'])
