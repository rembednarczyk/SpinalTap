import json,sys,math,glob
R='/tmp/claude-0/s/999399459739/scratchpad/reka2/'
def load(p):
    d={}
    for x in __import__('os').environ.get('SL','abc'):
        try: d.update(json.load(open(f'{R}{p}-{x}.json')))
        except FileNotFoundError: pass
    return d
D=math.dist
a=load(sys.argv[1]); b=load(sys.argv[2]) if len(sys.argv)>2 else None
ways=[]
for k in a:
    w=k.split(' ')[1]
    if w not in ways: ways.append(w)
def st(q,h): return [D(q[i]['w'][h],q[i-1]['w'][h]) for i in range(1,len(q))]
for w in ways:
    L=[]
    for n,d in(('przed',a),('po',b)):
        if d is None: continue
        ks=[k for k in d if k.endswith(' '+w)]
        last=max(r['seg'] for r in d[ks[0]])
        deep=min((min(r['low'][h] for r in d[k] if r['seg']==last),k.split()[0],'LP'[h]) for k in ks for h in(0,1))
        end=min((d[k][-1]['low'][h],k.split()[0],'LP'[h]) for k in ks for h in(0,1))
        hi=max((d[k][-1]['low'][h],k.split()[0],'LP'[h]) for k in ks for h in(0,1))
        nn=sum(min(min(r['low']) for r in d[k] if r['seg']==last)<-0.015 for k in ks)
        fast=max((max(D(r['w'][h],q['w'][h]) for q,r in zip(d[k],d[k][1:]) if r['seg']==last),k.split()[0]) for k in ks for h in(0,1))
        f=lambda t:f'{t[0]*100:.1f} {"".join(t[1:])}'
        L.append(f'{n}: najgl {f(deep)}, >1,5cm {nn}/{len(ks)}, koniec {f(end)}..{f(hi)}, krok {f(fast)}')
    if b:
        ks=[k for k in b if k.endswith(' '+w) and k in a]
        ex=max((max(p-o for p,o in zip(st(b[k],h),st(a[k],h))),k.split()[0],'LP'[h]) for k in ks for h in(0,1))
        dd=max((max(p['d'][i]-o['d'][i] for p,o in zip(b[k],a[k]) if p['d']),k.split()[0],str(i)) for k in ks for i in range(4))
        dm=max((max(p['d'][i] for p in b[k] if p['d'] and p['seg']==b[k][-1]['seg']),k.split()[0],str(i)) for k in ks for i in range(4))
        last=b[ks[0]][-1]['seg']
        pre=sum(p['j']!=o['j'] for k in ks for p,o in zip(b[k],a[k]) if p['seg']<last)
        L.append(f'nadmiar {f(ex)}, w ubraniu glebiej {f(dd)} max {f(dm)}, klatki rozne przed smiercia {pre}')
    print(w,'\n   '+'\n   '.join(L))
