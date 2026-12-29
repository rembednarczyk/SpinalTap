import re,sys
S='/tmp/claude-0/s/999399459739/scratchpad/v-pamiec-ci-'
def f(j):
    d={}
    for l in open(S+j+'.log'):
        m=re.search(r'^(\S+)\s+[✓❯↓×]\s+(?:\S+\s+)?((?:packages|tools|e2e)\S+\.test\.ts) \((\d+) test.*?\)\s*(\d+)?ms?',l)
        if m: d[m[2]]=(int(m[4] or 0),m[1][11:19])
    return d
a=f('162475626937'); o=[f(x) for x in sys.argv[1:]]
print('pliki',len(a),[len(x) for x in o],'suma s',sum(v[0] for v in a.values())/1000,[sum(v[0] for v in x.values())/1000 for x in o])
for i,x in enumerate(o):
    c=[k for k in a if k in x]; print('wspólne',len(c),'tu',sum(a[k][0] for k in c)/1000,'tam',sum(x[k][0] for k in c)/1000)
    miss=sorted([(x[k][0],k) for k in x if k not in a],reverse=True); print('brak tutaj:',len(miss),miss[:12])
print('najwolniejsze tu',sorted([(v[0],k,v[1],[x.get(k,(None,))[0] for x in o]) for k,v in a.items()],reverse=True)[:12])
