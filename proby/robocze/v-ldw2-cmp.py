import sys,collections
def rd(p): return {l.split('|')[0]:[float(x.split("#")[0]) for x in l.strip().split('|')[1:]] for l in open(p) if l.count('|')==4}
m,z=rd(sys.argv[1]),rd(sys.argv[2]); tol=float(sys.argv[3]) if len(sys.argv)>3 else .02
g=collections.defaultdict(lambda:[0,0,0,0,0,0,0])
for k in z:
  if k not in m: continue
  w=k.split(); key=' '.join(w[:4]); x=g[key]; a,b=m[k],z[k]
  x[0]+=1; x[1]=max(x[1],a[0]); x[2]=max(x[2],b[0]); x[3]=min(x[3],a[2]); x[4]=min(x[4],b[2]); x[5]+=b[0]>a[0]+tol; x[6]+=b[2]<a[2]-tol
for k,x in g.items(): print(f"{k:38} n{x[0]:3} far {x[1]:.2f}|{x[2]:.2f} low {x[3]:.2f}|{x[4]:.2f} gorzej {x[5]} nizej {x[6]}")
print('--- najgorsze przyrosty');
for k in sorted((k for k in z if k in m),key=lambda k:m[k][0]-z[k][0])[:22]: print(k,m[k],z[k])
