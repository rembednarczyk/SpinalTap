import sys,json,os
G='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
sys.dont_write_bytecode=True
import numpy as np, garmentcheck as gc, ruch
V='/tmp/claude-0/s/999399459739/scratchpad/v-e3f3/'; E='/tmp/claude-0/s/999399459739/scratchpad/e3f3/'
F={'A':(E+'mori/stala.vrm','przed','stala'),'cz2':(E+'mori/lancuszki-rzad.vrm','przed','lancuszki-rzad'),'teraz':(V+'moj.vrm','ost','n8')}
B={k:gc.Ubrany(v[0]) for k,v in F.items()}
for c in ['stanie','siad','kucanie','zwrot','chod','bieg']:
  for who in '12345':
    s=[]
    for k,(p,d,n) in F.items():
      f=E+f'pozy/{d}/{who}/{n}.json'
      if not os.path.exists(f): s.append(k+' -'); continue
      P=next(iter(json.load(open(f)).values()))[c]; b=B[k]; own=ruch.front(b)
      w=ruch.shaken(np.array([ruch.in_hips(b,q,own) for q in P]))
      s.append(f'{k} p99 {np.percentile(w,99):.1f} max {w.max():.1f} koniec {w[-10:].max():.2f}')
    print(c,who,' | '.join(s),flush=True)
