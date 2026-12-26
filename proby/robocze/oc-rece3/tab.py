import json,sys
def l(f):
    d={}
    try:
        for x in open(f):
            r=json.loads(x)
            for k in ([r] if 'dlon' in r else []): d[(r.get('who') or r.get('kto'),r['name'])]=r
    except FileNotFoundError: pass
    return d
A,B=l('pom-po.jsonl'),l('pom-przed.jsonl')
f=lambda v:'/'.join(str(round(x)) if isinstance(x,(int,float)) else str(x) for x in v) if isinstance(v,list) else str(v)
K=['dlon','kl','przed','sr','maxodst','kat','cala','skok','kls','szarp']
print('%-26s'%'', *['%-15s'%k for k in K])
for k,r in A.items():
    b=B.get(k)
    print('%-26s'%' '.join(map(str,k)),*['%-15s'%(f(r.get(q))+('|'+f(b.get(q)) if b else '')) for q in K])
