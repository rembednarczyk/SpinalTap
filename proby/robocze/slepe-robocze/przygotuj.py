import sys,secrets,hashlib
W='/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/'; sys.path.insert(0,W+'mods')
import numpy as np
from zapis import Osoba
a=Osoba('/tmp/claude-0/s/999399459739/scratchpad/lokiec-3dbuilds/lokiec.vrm'); b=Osoba(W+'podglad/lokiec-krazkowy-seryjny-m.vrm')
for i,(x,y) in enumerate(zip(a.obrazy,b.obrazy)):
    if bytes(x)!=bytes(y): print('rozny obraz',i,a.J['images'][i].get('name'),len(x),len(y))
for i,(x,y) in enumerate(zip(a.J['materials'],b.J['materials'])):
    if x!=y: print('rozny material',x,y)
# te same wlosy w obu: obraz z wersji podgladowej ciala
i,_=a.obraz(next(q['imat'] for q in a.prym if '_HAIR' in q['mat'])); a.obrazy[i]=b.obrazy[i]
a.zapisz('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/3db.vrm'); b.zapisz('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/blender.vrm')
