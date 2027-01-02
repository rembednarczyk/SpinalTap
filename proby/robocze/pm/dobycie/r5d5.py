from r5d4 import *
F=glob.glob(sys.argv[1]+'/*ostrze*.json')
P=[dict(mid=.2,T=T,k=k,spin=s,vmin=.3,vmax=vx) for T in(.45,.55) for k in(5,) for s in(1.1,1.35,1.6) for vx in(3,)]
with ProcessPoolExecutor(3) as ex: L=[x for x in ex.map(one4,[(f,P) for f in F]) if x]
for i,p in enumerate(P):
    q=[o[i] for _,o in L]; print(p,'najgl %.1f'%max(x[0] for x in q),'srodek %.2f-%.2f'%(min(x[1] for x in q),max(x[1] for x in q)),'chwyt %.2f-%.2f'%(min(x[2] for x in q),max(x[2] for x in q)),'w .6-.8:',sum(.6<=x[1]<=.8 for x in q),'/',len(q)); print('    ',*['%s:%.2f/%.1f'%(n.split('-',1)[0][3:6]+n.split('-')[2],o[i][1],o[i][0]) for n,o in sorted(L)])
