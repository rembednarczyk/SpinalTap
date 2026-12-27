import sys,json; sys.path[:0]=['tools/blender/characters']
import numpy as np
from glb import Glb
import bodymeasure as bm
g=Glb(sys.argv[1]); sk=g.json['skins'][bm.BODY]; names=[g.json['nodes'][j]['name'] for j in sk['joints']]; binds=g.array(sk['inverseBindMatrices']).reshape(-1,4,4).astype(float)
d=json.load(open(sys.argv[2]))[sys.argv[1]]
def lin(b,s,part='Foot'):
    n=f'J_Bip_{s}_{part}'; M=binds[names.index(n)]@np.array(b[n]).reshape(4,4); x=.052*(1 if s=='R' else -1)
    f=lambda y,z:(np.array([x,y,z,1])@M)[1]*100
    o=f(0,0); return o,(f(0,1)-o)/100,(f(1,0)-o)/100
for c in ('stoi','chod1','chodzi','siedzi','siedzi10s','bieg','rozmowa'):
    fr=d[c]
    for i in range(0,len(fr),max(1,len(fr)//12)):
        out=[]
        for s in 'LR':
            for part in ('Foot','ToeBase'):
                o,z,y=lin(fr[i],s,part); out.append(f'{s} {part[:3]} h={o:5.1f}+{z:5.2f}z+{y:4.2f}y tip(y=.022,z=-.18) {o+z*-18+y*2.2:5.1f} pieta {o+z*9+y*2.2:5.1f}')
        print(c,i,' | '.join(out[::2]), '| palce', out[1][5:24])
