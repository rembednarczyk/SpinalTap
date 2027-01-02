import json,subprocess,itertools,os
for st,ge,re_,ce,cb in [(.5,None,None,None,0),(.8,[.3,-.6,-.74],[.35,-.75,-.55],[.6,-.6,-.5],0),(.8,[.6,-.4,-.7],[.5,-.75,-.45],[.7,-.65,-.3],0),(.8,[.6,-.4,-.7],[.5,-.75,-.45],[.6,-.75,-.2],-.12),(.9,[.75,-.4,-.5],[.6,-.7,-.4],[.7,-.7,-.1],-.12)]:
    w={"off":.45,"into":.3,"ahead":1,"steady":st,"reach":{"to":[[0,1]]*3,"bow":[0,0,0]},"carry":{"to":[[0,1]]*3,"bow":[0,cb,0]},"turns":[[[.28,-.95,.12],[.1,.12,.98]]]}
    if ge: w['grip']={'elbow':ge}; w['reach']['elbow']=[re_]; w['carry']['elbow']=[ce]
    json.dump(w,open('wh.json','w')); print(st,ge,re_,ce,cb)
    o=subprocess.run('node h/out/main.mjs t2 pistolet-stoi',shell=True,env={**os.environ,'WAYTRY':'hip:wh.json'},capture_output=True,text=True).stdout; print('\n'.join(l[:200] for l in o.split('\n')[2:]))
    o=subprocess.run('node h/out/main.mjs t2 gang-pistolet-stoi 1',shell=True,env={**os.environ,'WAYTRY':'hip:wh.json'},capture_output=True,text=True).stdout.split('\n')
    for l in o[2:]:
        k=l[:2].strip()
        if k in('8','10','12','13','14','15','16','17','18','19','20'): print('  ',l[:8],l[l.index('| E'):l.index('| E')+48],l[l.index('| de'):l.index('| de')+34])
