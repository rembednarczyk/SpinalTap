import sys,json
G='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments'
sys.dont_write_bytecode=True; sys.path[:0]=[G,G+'/../characters']
import numpy as np, garmentcheck as gc, ruch
E='/tmp/claude-0/s/999399459739/scratchpad/e3f3/'
# o ile brzeg przy pasku (rzedy 3..8) wystaje ponad najwyzszy punkt paska (rzad 0..3), i odleglosc w pionie do spodni pod nim
for who in '14':
  for name,d,f in (('cz2','przed','lancuszki-rzad'),('teraz','f5','n10'),('wzor','f5','n10')):
    b=gc.Ubrany(E+f'mori/{f}.vrm'); P=next(iter(json.load(open(E+f'pozy/{d}/{who}/{f}.json')).values()))['kucanie']; own=ruch.front(b); r=[]
    for k in (20,40,60):
      p,_=b.posed(P[k]); q=np.load(E+f'wzor/{who}/kucanie.npz')['p'][k][:208].astype(float) if name=='wzor' else p[own]
      q=q.reshape(16,13,3); belt=p[own].reshape(16,13,3)[3]
      r.append(tuple(round(float((q[4:,e,1].max()-belt[e,1])*100),1) for e in (0,-1)))
    print(who,name,'brzeg ponad pasem cm (lewy,prawy) kl.20,40,60',r)
