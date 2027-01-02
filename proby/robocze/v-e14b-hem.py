import sys,os,numpy as np
R=sys.argv[1]; sys.path.insert(0,R+'/tools/blender/characters/test')
import test_wardrobe as T, glb, sewing
g=glb.Glb(T.FILE)
for m in g.json['meshes']:
    if m['name']=='Bluzka.baked':
        p=np.concatenate([g.array(q['attributes']['POSITION']) for q in m['primitives']]); print('plik: dół',p[:,1].min().round(5),'zakres |x|',np.abs(p[:,0]).max().round(5))
f=T.sewn('bluzka'); c,_=T.split_up(T.garment(f,'bluzka')[0]); o=np.argsort(c.p[:,1])[:6]; print('test: dół',c.p[:,1].min().round(6),c.p[o].round(5).tolist()); print('siatka ciała w teście',len(f.plain[0]),len(f.plain[3]))
