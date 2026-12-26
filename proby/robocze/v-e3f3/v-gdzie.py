import sys,json
G='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments'
sys.dont_write_bytecode=True; sys.path[:0]=[G,G+'/../characters']
import numpy as np, garmentcheck as gc, ruch
E='/tmp/claude-0/s/999399459739/scratchpad/e3f3/'
for n,d,f in (('A','przed','stala'),('cz2','przed','lancuszki-rzad'),('teraz','ost','n8')):
  b=gc.Ubrany(E+f'mori/{f}.vrm'); own=ruch.front(b)
  for c in ('bieg','zwrot w biegu','chod'):
    P=next(iter(json.load(open(E+f'pozy/{d}/1/{f}.json')).values()))[c]
    w=ruch.shaken(np.array([ruch.in_hips(b,q,own) for q in P])); k,i=np.unravel_index(w.argmax(),w.shape)
    print(n,c,'max %.0f mm klatka %d punkt rzad %d kol %d; klatek z >60 mm: %d; punktow >60: %d'%(w.max(),k+1,i//13,i%13,(w.max(1)>60).sum(),(w>60).sum()))
