import sys; sys.argv=[sys.argv[0]]+sys.argv[1:]
import importlib.util,collections
src=open('/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/tab.py').read().split('a=[an(p)')[0]; exec(src)
for p in sys.argv[1:]:
    r=an(p); g=collections.defaultdict(list)
    for (k,st,w,h),v in r.items():
        if w in('lewo','prawo') and h=='glowa': continue
        g[(k,st[:4],w,h)].append(v)
    print(p.split('/')[-1]); 
    for k,l in g.items(): print('  ',*k,l[0]['pada'],l[0]['lezy'],*(f"{n} {max(x[n] for x in l):.2f}" for n in('slizg','lezac','biodra','vb','vr','vs','dlon')),f"nogi {min(x['nogi'] for x in l):.2f}")
