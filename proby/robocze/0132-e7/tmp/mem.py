import json,struct,glob,re,io,os
from PIL import Image
tot={}
for f in sorted(glob.glob('packages/app/public/models/*.vrm')):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]; k=set()
    for m in j['materials']:
        t=m.get('pbrMetallicRoughness',{}).get('baseColorTexture')
        if t and not re.search('eyeextra',m['name'],re.I):
            t=j['textures'][t['index']]; k.add(t.get('extensions',{}).get('EXT_texture_webp',{}).get('source',t.get('source')))
    s=0
    for i in k:
        v=j['bufferViews'][j['images'][i]['bufferView']]; w,h=Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']])).size; s+=w*h*16/3/2**20
    tot[os.path.basename(f)]=round(s,1)
print(tot,'suma',round(sum(tot.values()),1),'bez kurosawa',round(sum(v for a,v in tot.items() if 'kuro' not in a),1))
