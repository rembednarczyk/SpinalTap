import sys,numpy as np,struct,json
sys.path[:0]=['tools/blender/characters']
from glb import Glb
d=float(sys.argv[3])
g=Glb(sys.argv[1]); q=next(m for m in g.json['meshes'] if m['name']=='Ubranie_15_buty')['primitives'][0]
a=g.json['accessors'][q['attributes']['POSITION']]; v=g.json['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)
b=bytearray(g.bin); p=np.frombuffer(bytes(b[o:o+v['byteLength']]),'<f4').reshape(-1,3).copy()
k=1-np.clip((p[:,1]-.04)/.09,0,1); p[:,1]-=d*k; print(p[:,1].min())
b[o:o+v['byteLength']]=p.tobytes(); a['min'][1]=float(p[:,1].min())
from headmesh import *
j=json.dumps(g.json,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
open(sys.argv[2],'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+bytes(b))
