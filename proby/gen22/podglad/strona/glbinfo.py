import sys,json,struct
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    acc=j['accessors']; tri=0
    for m in j['meshes']:
        for p in m['primitives']: tri+=acc[p['indices']]['count']//3 if 'indices' in p else 0
    ext=j.get('extensions',{}); v=ext.get('VRM',{})
    groups=[g.get('presetName') or g.get('name') for g in v.get('blendShapeMaster',{}).get('blendShapeGroups',[])]
    morph=max([len(p.get('targets',[])) for m in j['meshes'] for p in m['primitives']]+[0])
    fp=v.get('firstPerson',{})
    print(f.split('/')[-1],round(len(b)/1e6,1),'MB tri',tri,'mat',len(j['materials']),'joints',max(len(s['joints']) for s in j.get('skins',[])),'skins',len(j.get('skins',[])),'morph',morph,'lookAt',fp.get('lookAtTypeName'),'springGroups',len(v.get('secondaryAnimation',{}).get('boneGroups',[])))
    print('   ',groups)
