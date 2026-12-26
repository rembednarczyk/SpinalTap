import json
V='/tmp/claude-0/s/999399459739/scratchpad/'
def L(f): return {(r['cast'],r['seed'],r['name']):r for r in map(json.loads,open(V+f))}
a=L('v4-o-r2-k.jsonl');b=L('v4-o-po-k.jsonl');n=0;same=0
for k in a:
    if k in b:
        n+=1
        if a[k]['hash']==b[k]['hash']: same+=1
        else: print(k,'r2',a[k]['mean'],a[k]['hand'],a[k]['fore'],a[k]['jump'],'po',b[k]['mean'],b[k]['hand'],b[k]['fore'],b[k]['jump'])
print(same,'/',n)
