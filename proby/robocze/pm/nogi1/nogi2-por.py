import json,math,os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
J=['head','hips','kneeL','kneeR','ankL','ankR','wriL','wriR']
for f in sorted(os.listdir(P+'/nowe-po')):
    if not f.endswith('json'): continue
    for w in ('przed','po'):
        D=json.load(open(f'{P}/nowe-{w}/{f}')); R=D['rows']
        for i in sorted({r['id'] for r in R}):
            rs=[r for r in R if r['id']==i]; t=[]
            for j in J:
                m=max((math.dist(a['w'+j],b['w'+j]),b['step']) for a,b in zip(rs,rs[1:])); t.append(f'{j} {m[0]*100:.0f}@{m[1]}')
            print(f[:-5],w,'Seki' if rs[0]['her'] else 'Hebi',' '.join(t), 'fx',[(l['step'],l['fx']) for l in D['log'] if l['id']==i and l['fx']!='weapon'][:9])
