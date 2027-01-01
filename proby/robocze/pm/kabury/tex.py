import json,struct,io,sys
from PIL import Image
import numpy as np
M='/home/user/SpinalTap/.claude/worktrees/kabury/packages/app/public/models/'
ims=[]
for u in ['seki.vrm','ganger.vrm','kaito.vrm','civilian.vrm','mori.vrm','ripperdoc.vrm','kurosawa.vrm','base-female.vrm']:
    b=open(M+u,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bin=20+n+8
    for m in j['materials']:
        if 'Bottoms' in m['name'] or 'Onepiece' in m['name']:
            t=m['pbrMetallicRoughness'].get('baseColorTexture')
            if not t: continue
            tx=j['textures'][t['index']]; s=tx.get('source',tx.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))
            bv=j['bufferViews'][j['images'][s]['bufferView']]; o=bin+bv.get('byteOffset',0)
            im=Image.open(io.BytesIO(b[o:o+bv['byteLength']])).convert('RGBA'); print(u,m['name'],im.size,m['pbrMetallicRoughness'].get('baseColorFactor'),m.get('alphaMode'))
            a=np.asarray(im.resize((512,512),Image.BOX)).astype(float); k=8
            g=a.reshape(64,8,64,8,4).transpose(0,2,1,3,4).reshape(64,64,64,4); mean=g.mean(2); sd=g.std(2).max(-1)
            lum=mean[...,:3]@[.3,.59,.11]; ok=(mean[...,3]>250)&(sd<6)
            l=np.where(ok,lum,999); i=np.unravel_index(l.argmin(),l.shape); l2=np.where(ok,lum,-1); k2=np.unravel_index(l2.argmax(),l2.shape)
            print('   dark uv',(i[1]+.5)/64,(i[0]+.5)/64,mean[i].round(),' light',(k2[1]+.5)/64,(k2[0]+.5)/64,mean[k2].round())
            ims.append(im.convert('RGB').resize((380,380)))
w=Image.new('RGB',(380*4,380*((len(ims)+3)//4)))
for i,x in enumerate(ims): w.paste(x,(380*(i%4),380*(i//4)))
w.save('/tmp/claude-0/s/999399459739/scratchpad/pm/kabury/tex/all.png')
