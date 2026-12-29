import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/v2-poscig-'
m=sys.argv[1]
R={w:{(r['k'],r['seed'],r['deg']):r for r in map(json.loads,open(S+w+f'-{m}.txt'))} for w in 'cb'}
K=[k for k in R['b'] if k in R['c'] and R['b'][k]['stands'] and R['c'][k]['stands']]
for w in 'cb':
  v=[R[w][k] for k in K]; print(w,len(v),'doj',sum(r['arr']>=0 for r in v),'pch>.3',sum(r['push']>.3 for r in v),'max',max(r['push'] for r in v),'hits',sum(len(r['hits']) for r in v),'back',[r['back'] for r in v if r['back']],'npc',min(r['npc'] for r in v))
for k in sorted(K):
  a,b=R['c'][k],R['b'][k]; g=lambda r:(r['arr'],r['push'],r['rev'],r['far'],r['stood'],r['hits'],r['back'],r.get('walked')); print(k,g(a),g(b))
