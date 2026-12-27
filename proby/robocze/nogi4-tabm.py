import collections
S='/tmp/claude-0/s/999399459739/scratchpad/nogi4-'
rd=lambda w,h,p:{tuple(l.split('|')[1:5]):l.split('|') for l in open(f'{S}{w}-{h}-{p}.male')}
for h in ['nothing','fists','baton']:
  for p in ['seki0','seki1','man2']:
    try: R=[rd(w,h,p) for w in ('main','stare','wt')]
    except FileNotFoundError: continue
    g=collections.defaultdict(list)
    for k in R[0]: g[k[1]].append(k)
    for c,ks in g.items():
        f=lambda i,col:[float(R[i][k][col]) for k in ks]
        m=max(max(f(2,6)),max(f(2,5)))
        w=sum(max(a,b)>max(15,x+1) for a,b,x in zip(f(2,6),f(2,5),f(0,6)))
        if m>15 or '0.9' in c: print(h,p,c,'noga','/'.join(f'{max(f(i,6)):.1f}' for i in range(3)),'glowa','/'.join(f'{max(f(i,5)):.1f}' for i in range(3)),'>15','/'.join(str(sum(x>15 for x in f(i,6))) for i in range(3)),'gorsze od main',w)
