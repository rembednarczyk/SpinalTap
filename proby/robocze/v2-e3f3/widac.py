import sys,json
G='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
sys.dont_write_bytecode=True
import numpy as np, garmentcheck as gc, ruch
V='/tmp/claude-0/s/999399459739/scratchpad/v2-e3f3/'
b=gc.Ubrany(V+'moj.vrm'); own=ruch.front(b); mid=ruch.hem(b); full=ruch.hem(b,9)
for who in sys.argv[2].split(','):
  P=next(iter(json.load(open(V+f'pozy/{who}.json')).values()))
  for c in sys.argv[1].split(','):
    v=[ruch.seen(b,f) for f in P[c]]; ins=max(gc.inside(b,f) for f in P[c][::3])
    pl=[b.posed(f)[0] for f in P[c]]
    ways=ruch.shaken(np.array([ruch.in_hips(b,f,own) for f in P[c]]))
    print(who,c,'spodnie najw %.2f w %d/%d'%(max(v),sum(x>0 for x in v),len(v)),'w spodniach %.1f'%ins,'rabek srodek %.0f caly %.0f'%(max(ruch.corner(p[mid]) for p in pl),max(ruch.corner(p[full]) for p in pl)),'szarp p99 %.0f max %.0f spocz %.2f'%(np.percentile(ways,99),ways.max(),ways[-10:].max()),flush=True)
