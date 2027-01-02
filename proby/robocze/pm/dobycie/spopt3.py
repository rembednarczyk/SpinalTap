from spopt_f import *
for v in(1,1.2,1.4,1.6,1.8,2,2.2):
    for mode,deg in(('gra',0),('bok',1.1)):
        F=[fl(b,a,r,v,.4,mode,deg,'srodek') for n,b,a,r in D]; S=[score(b,a,r,f) for (n,b,a,r),f in zip(D,F)]
        print(v,mode,[sum(x>.005 for x in q) for q in S],['%.0f'%(100*max(q)) for q in S[:9]],'lad. m',' '.join('%.1f'%np.hypot(f[-1][1][0],f[-1][1][2]) for f in F[:9]))
