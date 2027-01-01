import json,struct,io,sys
from PIL import Image
import numpy as np
M='/home/user/SpinalTap/.claude/worktrees/kabury/packages/app/public/models/'
for u in ['seki.vrm','ganger.vrm','kaito.vrm','civilian.vrm','mori.vrm']:
    b=open(M+u,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bn=20+n+8
    for m in j['materials']:
        if 'Bottoms' in m['name']:
            t=m['pbrMetallicRoughness'].get('baseColorTexture'); tx=j['textures'][t['index']]; s=tx.get('source',tx.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))
            bv=j['bufferViews'][j['images'][s]['bufferView']]; o=bn+bv.get('byteOffset',0)
            im=Image.open(io.BytesIO(b[o:o+bv['byteLength']])).convert('RGB').resize((1024,1024),Image.BOX); a=np.asarray(im).astype(float)
            print(u,m['name'],m['pbrMetallicRoughness'].get('baseColorFactor'))
            g=a.reshape(64,16,64,16,3).transpose(0,2,1,3,4).reshape(64,64,256,3); mean=g.mean(2); sd=g.std(2).max(-1)
            seen={}
            for y in range(64):
                for x in range(64):
                    if sd[y,x]<3:
                        k=tuple((mean[y,x]//14).astype(int)); 
                        if k not in seen or sd[y,x]<seen[k][0]: seen[k]=(sd[y,x],x,y,mean[y,x])
            for k,v in sorted(seen.items(),key=lambda q:q[1][3].sum()): print('  uv %.3f %.3f'%((v[1]+.5)/64,(v[2]+.5)/64),v[3].round().astype(int),'sd %.1f'%v[0])
