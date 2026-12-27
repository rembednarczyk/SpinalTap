import json,sys
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
D={d:[r for r in json.load(open(f'{P}/{d}/palka-seki.json'))['rows'] if r['her']] for d in ['nowe-przed','nowe-po']+sys.argv[1:]}
for d,R in D.items():
    b=[r for r in R if r['step']==76][0]
    for r in R:
        if 79<=r['step']<=85: print(d,r['step'],'wriR',[round((r['wriR'][i]-(b['hips'][1] if i==1 else 0))*100) for i in range(3)],'dz od spoczynku',round((r['wriR'][2]-b['wriR'][2])*100),'wriL',[round((r['wriL'][i]-(b['hips'][1] if i==1 else 0))*100) for i in range(3)])
