import json,struct,sys
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bs=20+n+8
    s=set()
    for m in j['materials']:
        t=m.get('pbrMetallicRoughness',{}).get('baseColorTexture')
        if t is not None and 'eyeextra' not in m['name'].lower(): s.add(j['textures'][t['index']]['source'])
    tot=0
    for i in s:
        im=j['images'][i]; v=j['bufferViews'][im['bufferView']]; o=bs+v.get('byteOffset',0)
        w,h=struct.unpack('>II',b[o+16:o+24]); tot+=w*h
    print(f.split('/')[-1], round(len(b)/1e6,2),'MB', round(tot*16/3/2**20,1),'MiB')
