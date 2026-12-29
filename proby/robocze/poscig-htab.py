import json,sys,glob
D='/tmp/claude-0/s/999399459739/scratchpad/poscig/'
R={}
for t in sys.argv[1:]:
  for f in sorted(glob.glob(f'{D}{t}/hunt*.txt')):
    L=open(f).read().split('\n')
    for l in L:
      if l: r=json.loads(l); R.setdefault(t,{})[(r['mode'],r['name'],r['seed'])]=r
K=set.intersection(*[set(R[t]) for t in R])
med=lambda v: sorted(v)[len(v)//2] if v else None
for t in R:
  for m in ('auto','pieszo'):
    k=[q for q in sorted(K) if q[0]==m]; rs=[R[t][q] for q in k]
    H=[h for r in rs for h in r['hits']]; P=[h for h in H if h['what']=='parked']
    U=[u for r in rs for u in r['units']]
    first=[r['first'] for r in rs]
    o={}
    for h in H: o[h['what']]=o.get(h['what'],0)+1
    print(t,m,'biegow',len(rs),'wozow',len(U),'uderz.zapark',len(P),'w biegach',sum(any(h['what']=='parked' for h in r['hits']) for r in rs),'kJ sum',round(sum(h['J'] for h in P)/1000,1),'max',round(max([h['J'] for h in P] or [0])/1000,1),'>1kJ',sum(h['J']>1000 for h in P),'| wszystkie',o,'max sciana',round(max([h['J'] for h in H if h['what']=='wall'] or [0])/1000,1),'| stoi>10s',sum(u['stand']>10 for u in U),'przy zapark<4m',sum(u['stand']>10 and u['by']<4 for u in U),'duch',sum(u['ghost']>0 for u in U),'| przy niej',sum(f>=0 for f in first),'med',med([f for f in first if f>=0]),'sr',round(sum(f if f>=0 else 75 for f in first)/max(1,len(first)),1),'blisko s sr',round(sum(r['near'] for r in rs)/max(1,len(rs)),1),'arr med',med([u['arr'] for u in U if u['arr']>=0]))
if '-v' in sys.argv: pass
