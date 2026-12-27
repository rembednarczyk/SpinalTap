import json,sys,math,os
d=sys.argv[1]; thr=float(sys.argv[2]) if len(sys.argv)>2 else 0.13
only=sys.argv[3].split(',') if len(sys.argv)>3 else None
J=['head','hips','kneeL','kneeR','ankL','ankR','elbL','elbR','wriL','wriR']
for f in sorted(os.listdir(d)):
    if not f.endswith('.json'): continue
    if only and f[:-5] not in only: continue
    D=json.load(open(f'{d}/{f}')); R=D['rows']; fx={}
    for l in D['log']: fx.setdefault((l['step'],l['id']),[]).append(f"{l['fx']}{'' if l.get('d') is None else round(l['d'],2)}")
    ids=sorted({r['id'] for r in R})
    for i in ids:
        rs=[r for r in R if r['id']==i]
        print(f'== {f[:-5]} id {i} her={rs[0]["her"]}')
        mx={j:(0,0) for j in J}
        for a,b in zip(rs,rs[1:]):
            v={j:math.dist(a[j],b[j]) for j in J}
            for j in J: mx[j]=max(mx[j],(round(v[j],3),b['step']))
            big={j:round(v[j]*100) for j in J if v[j]>thr}
            e=fx.get((b['step'],i))
            if big or e: print(b['step'],b['act'],'fx',e or '',big, 'stag%.2f'%b['stag'],'SW' if b['sw'] else '', b['cov'][:60] if b['cov']!='null' else '')
        print('  max',mx)
