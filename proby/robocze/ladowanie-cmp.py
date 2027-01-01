import sys
def rd(f):
    d={}
    for l in open(f):
        p=[x.strip() for x in l.split('|')]
        if len(p)>5: d[p[0],p[1]]=(float(p[3].split()[2]),p[3].split()[3],float(p[4].split()[1]))
        else: print(l[:300])
    return d
a,b=rd(sys.argv[1]),rd(sys.argv[2])
bad=0
for k in b:
    x=a.get(k); y=b[k]; lim=.15 if k[0].endswith('60') else .25
    f=('  >CEL' if y[0]>lim else '')+('  GORZEJ' if x and y[0]>x[0]+.005 else '')+('  GLEBIEJ' if x and y[2]<x[2]-.005 else '')
    if f or len(sys.argv)>3: print(f"{k[0]:10} {k[1]:20} skok {x[0]:.3f}{x[1]} -> {y[0]:.3f}{y[1]} dol {x[2]:.3f} -> {y[2]:.3f}{f}")
    bad+=bool(f)
print(len(b),bad)
