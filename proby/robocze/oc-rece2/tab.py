import json,sys,os
W=os.path.dirname(__file__)
D={k:{(r['who'],r['pose'],r['extra']):r for r in json.load(open(f'{W}/pomiar-{k}.json'))} for k in ('przed','po') if os.path.exists(f'{W}/pomiar-{k}.json')}
po=D['po']; pr=D.get('przed',{})
mm=lambda v:'/'.join(f'{x*1000:.0f}' for x in v)
dg=lambda v:'/'.join(f'{x:.0f}' for x in v)
poses=[]
for k in po:
    if (k[1],k[2]) not in poses: poses.append((k[1],k[2]))
for p in poses:
    print(f'== {p[0]} {p[1]}   L/P; dłoń mm | przedr | śr.odstęp | max | kąt | zgięcie | skok/kl | szarp')
    for k,r in po.items():
        if (k[1],k[2])!=p: continue
        f=lambda r:f"{mm(r['hand']):>8}|{mm(r['fore']):>8}|{mm(r['mean']):>8}|{mm(r['far']):>8}|{dg(r['out']):>6}|{dg(r['bent']):>6}|{mm(r['jump']):>8}|{mm(r['jerk']):>8}"
        q=pr.get(k)
        print(f"{k[0]:9} po {f(r)}" + (f"  || przed {f(q)}" if q else '') + (f"  {r['into']}" if max(r['hand'])>.004 else ''))
