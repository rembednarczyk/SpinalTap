import sys,io,numpy as np
sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/characters')
from glb import Glb
from PIL import Image
g=Glb('/home/user/SpinalTap/.claude/worktrees/mori-atlas/packages/engine/test/whole-figure.glb')
t=g.json; v=t['bufferViews'][t['images'][0]['bufferView']]
im=np.asarray(Image.open(io.BytesIO(bytes(g.bin[v['byteOffset']:v['byteOffset']+v['byteLength']]))).convert('RGB')).astype(int)
print(im.shape)
for m in t['meshes']:
  for q in m['primitives']:
    uv=g.array(q['attributes']['TEXCOORD_0']); tr=g.array(q['indices']).reshape(-1,3).astype(int)
    S=np.array([[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]])
    at=(uv[tr][:,None]*S[None,:,:,None]).sum(2).reshape(-1,2)
    c=im[(at[:,1]*2048).astype(int).clip(0,2047),(at[:,0]*2048).astype(int).clip(0,2047)]
    print(m['name'],t['materials'][q['material']]['name'],'med #%02x%02x%02x'%tuple(np.median(c,0).astype(int)),'min',c.max(1).min(),'<20',(c.max(1)<20).mean().round(4),'<40',(c.max(1)<40).mean().round(4))
