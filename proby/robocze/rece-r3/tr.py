import json,sys
for x in open(sys.argv[1]):
    r=json.loads(x)
    if 't' in r:
        if r['t']==1:
            for q in ('gap','out','bend'): print(f"{r['who']} {r['name']} {'LP'[r['k']]} w-{q:8}",r[q])
        else: print(f"{r['who']} {r['name']} {'LP'[r['k']]}   {r['nm']:8}",r['v'])
