import json,os
S='/tmp/claude-0/s/999399459739/scratchpad/testy/'
def L(f): return json.load(open(S+f+'/mutate.json'))
R={}
for f in ['mut-przed','mut-po','mut-przed2','mut-po2','mut-p2-przed','mut-p2-po']:
    d=L(f); m={}
    for r in d['rows']: m[r['name']]=(r['expected'],r['outcome']['result'],len(r['outcome']['failed']))
    R[f]=m
    from collections import Counter
    print(f,d['ref'],d['sha'][:9],d['spec'] if isinstance(d['spec'],str) else type(d['spec']),len(m),Counter((e,x) for e,x,_ in m.values()))
for x,y in [('mut-przed','mut-po'),('mut-przed2','mut-po2'),('mut-przed','mut-przed2'),('mut-po','mut-po2')]:
    c=set(R[x])&set(R[y]); print('==',x,y,'wspolne',len(c))
    for n in sorted(c):
        if R[x][n][:2]!=R[y][n][:2]: print('  ROZNE',n,R[x][n],R[y][n])
own=json.load(open('/home/user/SpinalTap/.claude/worktrees/testy/docs/mutacje/szybsze-testy.json'))
print(type(own), len(own) if isinstance(own,list) else {k:(len(v) if hasattr(v,'__len__') else v) for k,v in own.items()})
print('--- nielapane wlasne')
on={m['name'] if 'name' in m else m.get('nazwa') for m in own['mutacje']}
for f in ['mut-przed','mut-po2']:
    for n,v in R[f].items():
        if v[1]=='przechodzi' and ('[' in n and n.endswith(']')): print(f,n,v, 'w liscie' if n in on else 'usunieta')
print('nowe w liscie bez wyniku', [n for n in on if n not in R['mut-po2'] and n not in R['mut-p2-po']])
print(list(own['mutacje'][0].keys()))
