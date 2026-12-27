import sys,collections
S='/tmp/claude-0/s/999399459739/scratchpad/nogi4-w-'
rd=lambda n:{tuple(l.split('|')[:4]):[tuple(map(float,x.split(','))) for x in l.rstrip().split('|')[4].split()] for l in open(S+n+'.txt')}
b=rd('baza')
for n in sys.argv[1:]:
    o=rd(n); g=collections.defaultdict(list)
    for k in b:
        d=max(abs(x-y) for p,q in zip(b[k],o[k]) for x,y in zip(p[:2],q[:2]))
        g[k[:3]].append((d,k[3],sum(max(p[0],p[1]) for p in b[k][:12]),sum(max(p[0],p[1]) for p in o[k][:12]),max(p[3] for p in b[k]),max(p[3] for p in o[k]),max(p[2] for p in b[k]),max(p[2] for p in o[k])))
    print('==',n,'rozne',sum(x[0]>.05 for v in g.values() for x in v),'/',len(b))
    for k,v in g.items():
        if max(v)[0]>.05:
            m=max(v); print(*k,'n',sum(x[0]>.05 for x in v),'maxd %.1f faza %s'%m[:2],'droga12 %.0f/%.0f'%(sum(x[2] for x in v)/21,sum(x[3] for x in v)/21),'noga %.1f/%.1f glowa %.1f/%.1f'%(max(x[4] for x in v),max(x[5] for x in v),max(x[6] for x in v),max(x[7] for x in v)))
    k=max(b,key=lambda k:max(abs(x-y) for p,q in zip(b[k],o[k]) for x,y in zip(p[:2],q[:2])))
    print(k); 
    for i,(p,q) in enumerate(zip(b[k],o[k])): print(i,p,q)
