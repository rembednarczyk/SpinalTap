import json,sys,glob,collections
for f in glob.glob(sys.argv[1]+'/*'):
  d=json.load(open(f)); N={n['id']:n for n in d['nodes']}; par={}
  for n in d['nodes']:
    for c in n.get('children',[]): par[c]=n['id']
  self=collections.Counter()
  for s,dt in zip(d['samples'],d['timeDeltas']): self[s]+=dt
  roots=sys.argv[2:]
  for r in roots:
    agg=collections.Counter(); tot=0
    for s,t in self.items():
      x=s; hit=False
      while x in N:
        if N[x]['callFrame']['functionName']==r: hit=True;break
        x=par.get(x)
        if x is None: break
      if hit:
        c=N[s]['callFrame']; agg[c['functionName']+':'+c['url'].split('/')[-1][:30]+':'+str(c['lineNumber'])]+=t; tot+=t
    if tot: print(r,round(tot/1000),[(k,round(v/1000)) for k,v in agg.most_common(12)])
