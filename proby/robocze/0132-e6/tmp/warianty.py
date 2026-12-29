import sys,copy,json
sys.path.insert(0,'tools/blender/characters')
from glb import Glb
import struct
S='/tmp/claude-0/s/999399459739/scratchpad/'; T=S+'0132-e6/tmp/'
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]), b[20+n:]
def save(f,j,rest):
    d=json.dumps(j,separators=(',',':')).encode(); d+=b' '*(-len(d)%4); open(f,'wb').write(struct.pack('<4sIII4s',b'glTF',2,20+len(d)+len(rest),len(d),b'JSON')+d+rest)
j,r=load(S+'0132-e4/mori-po.vrm')
m=next(m for m in j['meshes'] if m['name']=='Ubranie_30_fartuch')['primitives'][0]
old=m['material']; j['materials'].append({**copy.deepcopy(j['materials'][old]),'name':'M00_001_02_Tops_01_CLOTH'}); m['material']=len(j['materials'])-1
v=j['extensions']['VRM'].get('materialProperties')
if v: v.append({**copy.deepcopy(v[old]),'name':'M00_001_02_Tops_01_CLOTH'})
save(T+'e4-wlasny.vrm',j,r)
