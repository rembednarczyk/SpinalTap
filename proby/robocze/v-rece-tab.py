import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
def load(f):
    d={}
    try:
        for l in open(S+f): x=json.loads(l); d[(x['what'],x['cast'])]=x
    except FileNotFoundError: pass
    return d
a,b=load(sys.argv[1]),load(sys.argv[2])
mm=lambda v:'/'.join(f'{x*1000:.0f}' for x in v)
f=lambda x: '' if not x else f"dlon {mm(x['hand']):>8} przedr {mm(x['fore']):>7} sr {mm(x['mean']):>7} max {mm(x['far']):>7} min {mm(x['near']):>6} kat {x['out'][0]:.0f}/{x['out'][1]:.0f} skok {mm(x['jump']):>7}"
last=None
for k in b:
    pass
for w in dict.fromkeys(k[0] for k in b):
    print('##',w)
    for k in b:
        if k[0]==w:
            print(f"{k[1]:9} {f(a.get(k))}\n{'':9} {f(b[k])}" if a.get(k) else f"{k[1]:14} {f(b[k])}")
