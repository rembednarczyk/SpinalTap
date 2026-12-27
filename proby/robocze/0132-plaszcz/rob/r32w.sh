for c in ${C:-stanie zwrot bieg siad kucanie}; do python3 - $c "$@" <<'P'
import sys,json; sys.path.insert(0,'.'); sys.argv[0]='x'
from widac import one; from multiprocessing import Pool
c=sys.argv[1]; k=list(range(5,{'stanie':60,'chód':60,'bieg':90,'zwrot':90}.get(c,125),7))
with Pool(4) as p:
    for f in sys.argv[2:]:
        r=sum(p.map(one,[(f,c,k[i::4]) for i in range(4)]),[]); v=[x[1][0] for x in r]; w=max(r,key=lambda x:x[1][0]); print('%-8s %-9s max %5.1f sr %4.1f'%(c,f,max(v),sum(v)/len(v)),w)
P
done
