import sys,collections
for fn in sys.argv[1:]:
    d=collections.defaultdict(list)
    for l in open(fn):
        g,h,w,p,s,le,he=l.split(); d[(h,g,'seki' if w[:4]=='seki' else 'man')].append((float(s),float(le),float(he),w,p))
    print(fn.split('/')[-1],'grupa: slizg max (kto faza) n>19 | noga max | glowa max')
    for k in sorted(d):
        v=d[k]; a=max(v); b=max(v,key=lambda x:x[1]); c=max(v,key=lambda x:x[2])
        print(*k,f"{a[0]} ({a[3]} {a[4]}) {sum(x[0]>19 for x in v)}/{len(v)} | {b[1]} ({b[3]} {b[4]}) | {c[2]} ({c[3]} {c[4]})")
