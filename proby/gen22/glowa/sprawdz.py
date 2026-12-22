"""Odczyt pliku tą samą drogą co ganger.vrm (raw=True) i obsada obok."""
import lib,sys
import scene as s
from scene import *
def wczytaj(path):
    lib.P=path;s.J,s.ACC=lib.load();b=open(path,'rb').read();import io,struct,json
    n,=struct.unpack_from('<I',b,12);o=20+n+8;s.TEX=[]
    for im in s.J['images']:
        v=s.J['bufferViews'][im['bufferView']];s.TEX.append(Image.open(io.BytesIO(b[o+v.get('byteOffset',0):][:v['byteLength']])))
    names=[m['name'] for m in s.J['materials']]
    return ganger
M='/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/app/public/models/'
wczytaj(D+'mori_glowa_A.vrm');K=dict(size=480,h=.3,target=(0,1.6,-.02))
ims=[render(ganger(raw=True,morph=m),y,**K) for m,y in((None,0),({0:1.},0),({1:.8},0),(None,35))]
sheet(ims,4,D+'plik_A_odczyt.png',['mori_glowa_A.vrm z pliku','mrugniecie (morph 0)','usta a (morph 1)','3/4'])
row=[]
for f in('kaito','kurosawa'):
    wczytaj(M+f+'.vrm');p=ganger(raw=True);Y=max(q.P[:,1].max() for q in p if 'Face' in q.name)
    row.append(render(p,20,size=480,h=.36,target=(0,Y-.125,-.02)))
wczytaj(D+'mori_glowa_A.vrm');row.append(render(ganger(raw=True),20,size=480,h=.36,target=(0,1.612,-.02)))
row.append(Image.open(D+'f_B35.png').resize((480,480),3))
# gabinet: ambient i wypełnienie z zestawu klubu, bez księżyca
L0=s.LIGHT.copy();s.LIGHT[:]=np.concatenate([norm([.35,.8,-.45]),hx('#2a2128'),hx('#3a3242'),hx('#dcccc0'),[.55],norm([-.75,.55,-.6]),hx('#ffb469')*.35,hx('#7d7ab2'),hx('#9ff6ff'),[.55]])
row.append(render(ganger(raw=True),20,size=480,h=.36,target=(0,1.612,-.02)))
row.append(render(ganger(raw=True),20,size=480,h=1.0,target=(0,1.45,-.02)))
sheet(row,3,D+'obok_obsady.png',['kaito.vrm','kurosawa.vrm','A z pliku','B (3/4)','A, ciemne wnetrze (barwy presetow gry)','A, dystans rozmowy'])
