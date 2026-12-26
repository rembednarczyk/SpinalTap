import sys,json
G='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments'
sys.dont_write_bytecode=True; sys.path[:0]=[G,G+'/../characters']
import numpy as np, garmentcheck as gc, ruch
from scipy.spatial import cKDTree
E='/tmp/claude-0/s/999399459739/scratchpad/e3f3/'
for who in '12345':
  for name,d,f in (('A','przed','stala'),('cz2','przed','lancuszki-rzad'),('teraz','ost','n8'),('wzor','ost','n8')):
    b=gc.Ubrany(E+f'mori/{f}.vrm'); P=next(iter(json.load(open(E+f'pozy/{d}/{who}/{f}.json')).values()))['kucanie']
    r=[]
    for k in (10,20,60):
      p,_=b.posed(P[k]); leg=np.unique(b.t[b.layer=='spodnie']); own=ruch.front(b)
      q=np.load(E+f'wzor/{who}/kucanie.npz')['p'][k][:208].astype(float) if name=='wzor' else p[own]
      d_,_i=cKDTree(p[leg]).query(q.reshape(16,13,3)[5:]); r.append((round(float(d_[:,[0,-1]].max()*100),1), round(float(d_.max()*100),1)))
    print(who,name,'najdalej od spodni: brzegi/cala, cm, kl.10,20,60',r)
