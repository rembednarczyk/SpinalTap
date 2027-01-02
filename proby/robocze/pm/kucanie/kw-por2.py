# zwarte: liczba grup ponad 1,1, suma nadmiarów, maks. krok kostki i szarpnięcie
import json,sys,collections
b=json.load(open(sys.argv[1]))
for x in sys.argv[2:]:
    d=json.load(open(x)); g=collections.OrderedDict()
    for k in d:
        w=k.split('|')
        if k in b: g.setdefault((w[1],w[4],w[2],w[0],w[3]),[]).append(k)
    R=[]
    for q,ks in g.items():
        R.append((q,[max(d[k][i] for k in ks)/max(b[k][i] for k in ks) for i in (0,1,2,5)]+[max(d[k][0] for k in ks)]))
    n=len(R); m=lambda i:sum(r[1][i] for r in R)/n
    print('%-16s grup %d | kolano>1,1: %d biodra>1,1: %d | średnio kol %.2f bio %.2f kost %.2f szarp %.2f |'%(x.split('/')[-1],n,sum(r[1][0]>1.1 for r in R),sum(r[1][1]>1.1 for r in R),m(0),m(1),m(2),m(3)),' '.join('%s%s%s:%.2f(%.1f)'%(q[0],q[1][0],q[2],v[0],v[4]) for q,v in sorted(R,key=lambda r:-r[1][0])[:8]))
