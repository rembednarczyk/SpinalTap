import json,sys,collections
def top(f):
    p=json.load(open(f)); N={n['id']:n for n in p['nodes']}; c=collections.Counter(); dt=p['timeDeltas']
    for s,d in zip(p['samples'],dt):
        n=N[s]['callFrame']; c[n['functionName']+' '+n['url'].split('/')[-1].split('?')[0]+':'+str(n['lineNumber']+1)]+=d/1000
    return c
a,b=top(sys.argv[1]),top(sys.argv[2]); print(round(sum(a.values())),round(sum(b.values())))
for k,_ in sorted(((k,b[k]-a[k]) for k in set(a)|set(b)),key=lambda x:-x[1])[:14]: print(round(a[k]),round(b[k]),k)
