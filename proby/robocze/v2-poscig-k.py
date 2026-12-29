import json,glob
S='/tmp/claude-0/s/999399459739/scratchpad/v2-poscig-'
R={}
for w in('c','wt','b'):
  R[w]={(r['name'],r['mode'],r['seed']):r for f in glob.glob(S+w+'-K?.txt') for r in map(json.loads,open(f))}
K=set.intersection(*[set(R[w]) for w in R])
for m in('stoi','idzie'):
  for w in R:
    v=[R[w][k] for k in K if k[1]==m]; o={};e={}
    for r in v:
      for a,j in r['hits']: o[a]=o.get(a,0)+1; e[a]=e.get(a,0)+j
    print(m,{'c':'baza','wt':'bez skretu','b':'koncowa'}[w],len(v),'dociera',sum(r['first']>=0 for r in v),'sr',round(sum(r['first'] if r['first']>=0 else 60 for r in v)/max(1,len(v)),2),{a:(o[a],round(e[a]/1000,1)) for a in o})
print('rozne b/wt',sum(R['b'][k]!=R['wt'][k] for k in K))
for k in sorted(K):
  a,b=R['c'][k]['first'],R['b'][k]['first']
  if abs(a-b)>2: print(k,a,b)
