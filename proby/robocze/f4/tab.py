import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4')
import sys; sys.argv=['m','1','/tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/n10.vrm','x']
from miara import *
for n in ('przed:stala','przed:lancuszki-rzad','f5:n10'):
    P,b=load(n,'1'); own=ruch.front(b); H=ruch.hem(b,9); M=ruch.hem(b)
    for c in clips:
        X=[b.posed(f)[0] for f in P[c]]; m=[ruch.corner(x[M]) for x in X]; h=[ruch.corner(x[H]) for x in X]; sh=ruch.shaken(np.array([ruch.in_hips(b,f,own) for f in P[c]]))
        print(n,c,f'srodek {np.mean(m):.1f} ({max(m):.1f}) caly {np.mean(h):.1f} ({max(h):.1f}) max {sh.max():.0f} >60 {(sh>60).sum()}',flush=True)
