import json,math
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1/'
for f,a,b in(('pomiar-po/stop',80,100),('nowe-po/palka-seki',76,112)):
    try: R=json.load(open(P+f+'.json'))['rows']
    except Exception as e: print(f,e);continue
    print(f, max(r['step'] for r in R)); p=None
    for r in R:
        if r['id']!=1 or not a<=r['step']<=b: continue
        if p: print(r['step'],r['act'],'SW' if r['sw'] else '  ',*[f"{j} y{r['w'+j][1]*100:.0f} d{100*math.dist(r['w'+j],p['w'+j]):.1f}" for j in('ankL','ankR','kneeR','kneeL','head')])
        p=r
