import json
W='/tmp/claude-0/s/999399459739/scratchpad/oc-rece5/'
L=lambda k:{(r['who'],r['name']):r for r in map(json.loads,open(W+f'r-{k}.jsonl'))}
a,b=L('po'),L('przed'); n=0
for k in a:
    if k not in b: continue
    if k[1][0]=='=':
        n+=1
        if a[k]['h']!=b[k]['h']: print('ROZNE',k)
print('porownane "=":',n)
for k in a:
    if k[1][0]!='=':
        f=lambda r:f"dł {r['dlon']} n {r['n5']} skok {r['skok']} odst {r['odst']} tył {r['tyl']} max {r['tmax']}"
        print(k[0],k[1],f(a[k]),'|| przed',f(b[k]) if k in b else '')
