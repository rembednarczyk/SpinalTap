import json,struct,sys,re
import numpy as np
src=open('pomiar.py').read().split("for i,nd in enumerate(j['nodes']):\n    if any")[0]
sys.argv=['x','../../seki/po/v2.vrm'];exec(src)
for m in j['meshes']:
    for q in m['primitives']:
        nm=j['materials'][q['material']]['name']
        P=acc(q['attributes']['POSITION'])[np.unique(acc(q['indices']))]
        bb=P[(abs(P[:,0])<.03)&(P[:,2]>.0)]
        if len(bb) and ('HAIR' in nm or 'Tops' in nm or 'Accessory' in nm): print(nm,'srodek tylu |x|<3cm: y',bb[:,1].min().round(3),bb[:,1].max().round(3))
        if 'Tops' in nm:
            bb=P[(abs(P[:,0])<.05)&(P[:,2]>.03)];print('kolnierz tyl max',bb[:,1].max())
for i,t in enumerate(j['extensions']['VRM']['humanoid']['humanBones'][:2]):print(t)
