import json,struct,sys,glob
for f in sorted(sys.argv[1:]):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    print('==',f.split('/')[-1], len(b)//1024,'KB', 'imgs',[i.get('mimeType','?')[6:] for i in j.get('images',[])][:3])
    for m in j.get('materials',[]):
        p=m.get('pbrMetallicRoughness',{}); c=p.get('baseColorFactor',[1,1,1,1])
        print('  ',m.get('name'), m.get('alphaMode','O')[0], '' if c[:3]==[1,1,1] else [round(x,3) for x in c[:3]], 'tex' if 'baseColorTexture' in p else 'NOTEX', 'OCC' if 'occlusionTexture' in m else '')
