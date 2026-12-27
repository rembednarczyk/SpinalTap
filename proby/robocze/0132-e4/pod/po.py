import sys; sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import garmentbuild as gb, os
a,card,el,f=gb.asked(['--card','tools/blender/characters/chars/mori/karta.json','--ubrania','koszula,buty,spodnie,fartuch','--out','/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm','--baza','/tmp/claude-0/s/999399459739/scratchpad/0132-e4/glowa.vrm','--cale']); assert not f,f
d,s=gb.dressed(card,a.garments,el,a.materials,a.baza,False,False,a.plachta,True)
open('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm','wb').write(d); print({k:v for k,v in s.items() if k!='warstwy'},len(d)); print({k:(v['bylo'],v['zostalo'],v['limit']) for k,v in s['warstwy'].items()})
