from r5d4 import *
F=glob.glob(sys.argv[1]+'/*palka*.json')
P=[dict(mid=.2,k=5,T=T,spin=1.6,vmax=3) for T in(1,1.1)]
with ProcessPoolExecutor(3) as ex: L=[x for x in ex.map(one4,[(f,P) for f in F]) if x]
for b in('palka',):
  for i,p in enumerate(P):
    q=[o[i] for n,o in L if b in n]; print(b,p,'najgl %.1f'%max(x[0] for x in q),'srodek %.2f-%.2f'%(min(x[1] for x in q),max(x[1] for x in q)),'chwyt %.2f-%.2f'%(min(x[2] for x in q),max(x[2] for x in q)),'sr %.2f'%np.mean([x[1] for x in q]))
    for w in sorted({n.split('-')[0] for n,_ in L}): print('   ',w,*['%s:%.2f/%.1f%s'%(n.split('-')[2],o[i][1],o[i][0],'!' if o[i][4] else '') for n,o in sorted(L) if b in n and n.startswith(w+'-')])
