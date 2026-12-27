import collections,sys
S='/tmp/claude-0/s/999399459739/scratchpad/nogi4-'; V=sys.argv[1].split(',')
for h in ['nothing','fists','baton']:
  g=collections.defaultdict(list)
  for p in ['seki0','seki1']:
    try: R=[{tuple(l.split('|')[1:5]):l.split('|') for l in open(f'{S}{w}-{h}-{p}.male')} for w in V]
    except FileNotFoundError: continue
    for k in R[0]:
      if '0.9' in k[1]: c='drzy0.9'
      else: c=k[1].split()[1]
      g[c].append([max(float(r[k][5]),float(r[k][6])) for r in R])
  for c,v in g.items(): print(h,c,len(v),'max','/'.join(f'{max(x[i] for x in v):.1f}' for i in range(len(V))),'>15','/'.join(str(sum(x[i]>15 for x in v)) for i in range(len(V))))
