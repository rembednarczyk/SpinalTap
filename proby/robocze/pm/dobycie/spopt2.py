from spopt_f import *
best=[]
for dirn in('od','srodek'):
    for v in(1.4,1.8,2.2):
        for mode,deg in(('bok',.8),('bok',1.2),('bok',1.6),('nic',0),('bok',3.2)):
            for late in(1,1.6,2.4):
                S=[score(b,a,r,fl(b,a,r,v,.4,mode,deg,dirn,late=late)) for n,b,a,r in D]
                c=[sum(x>.005 for x in q) for q in S]; best.append((sum(c),max(c),v,mode,deg,dirn,late,c,['%.0f'%(100*max(q)) for q in S[:5]]))
best.sort(key=lambda q:q[:3])
for q in best[:16]: print(q)
for n,b,a,r in D[:4]:
    o=r[a-1]; print(n,'w ciele przed smiercia', o['w'].get('bron'),'od pochwy cm',100*np.linalg.norm(np.array(o['model']['at'])-np.array(o['stowedMelee']['at'])), o['model']['mz'],o['stowedMelee']['mz'])
