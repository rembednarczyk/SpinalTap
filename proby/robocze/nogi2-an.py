import json,glob,math,os
S='/tmp/claude-0/s/999399459739/scratchpad/'
for p in sorted(glob.glob(S+'nogi2-ar-po/*.json')):
    n=os.path.basename(p)[:-5]; o=[]
    for w in ('przed','po'):
        q=f'{S}nogi2-ar-{w}/{n}.json'
        if not os.path.exists(q): o.append('brak'); continue
        R=json.load(open(q))['rows']; ids={}
        for r in R: ids.setdefault((r['her']),{}).setdefault(r['id'],[]).append(r)
        want=[False] if n.startswith(('ranny','oslona')) else [True]
        for her in want:
            for i,rs in ids.get(her,{}).items():
                b={}
                for a,c in zip(rs,rs[1:]):
                    for j,ks in (('glowa',['head']),('kostka',['ankL','ankR'])):
                        for k in ks:
                            d=math.dist(a[k],c[k])*100
                            if d>b.get(j,(0,))[0]: b[j]=(d,c['step'],c['act'])
                o.append(w+' '+' '.join(f'{k} {v[0]:.0f}@{v[1]}' for k,v in b.items())+(f" hurt {rs[-1]['hurt']}" if 'ranny' in n else ''))
    print(n,'|',' | '.join(o))
