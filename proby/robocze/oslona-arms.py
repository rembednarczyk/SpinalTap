import re,sys
def rd(f):
    d={}
    for l in open(f):
        m=re.match(r'(.*?): hand ([\d.]+) fore ([\d.]+) jump ([\d.]+) \| (.*)',l)
        if m: d[m[1]]=(float(m[2]),float(m[3]),float(m[4]),m[5])
    return d
a,b=rd(sys.argv[1]),rd(sys.argv[2])
for k in a:
    base=k.rsplit(' ',2)
    x,y=a[k],b[k]
    if max(y[0]-x[0],y[1]-x[1])>0.003 or 'whole' in k: print(f"{k}: hand {x[0]:.3f}->{y[0]:.3f} fore {x[1]:.3f}->{y[1]:.3f} jump {x[2]:.2f}->{y[2]:.2f} | {y[3][:110]}")
