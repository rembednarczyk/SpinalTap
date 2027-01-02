# por.py a b : maksima zbiorcze (obie postacie) slizg/lezac/vr/nogi obok siebie
import sys,collections
src=open('/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/tab.py').read().split('a=[an(p)')[0]; exec(src)
T=[an(p) for p in sys.argv[1:]]
g=collections.OrderedDict()
for (k,st,w,h) in T[0]:
    if w in('lewo','prawo') and h=='glowa': continue
    g.setdefault((k,st[:4],w,h),[]).append((k,st,w,h))
for k,l in g.items():
    print(f"{' '.join(k):24}",' | '.join(f"sl {max(t[x]['slizg'] for x in l):.2f} lez {max(t[x]['lezac'] for x in l):.2f} vr {max(t[x]['vr'] for x in l):4.1f} vb {max(t[x]['vb'] for x in l):3.1f} nogi {min(t[x]['nogi'] for x in l):.2f}" for t in T))
