import re,sys
def rd(f):
    d={}
    for l in open(f):
        m=re.match(r'(.*?): biodra ([\d.]+) glowa ([\d.]+)@([\d.]+) 1kl ([\d.]+) bron ([\d.]+) dlonie ([\d.]+) min (\S+)(?: dlonW (\S+) przedW (\S+) n(\d+) (\S*))? kon ([^|]*)',l)
        d[m[1]]=m
    return d
a,b=rd(sys.argv[1]),rd(sys.argv[2]); th=float(sys.argv[3]) if len(sys.argv)>3 else 0
print("biodra glowa(kiedy) bron dlonie min | wW | kon")
for k in a:
    if k not in b: continue
    x,y=a[k],b[k]
    f=lambda i:f"{float(x[i]):.2f}>{float(y[i]):.2f}"
    ex=[p for p in zip(re.split('[ /]',x[13].strip()),re.split('[ /]',y[13].strip()))]
    de=max(abs(float(p)-float(q)) for p,q in ex)
    if len(sys.argv)>4 and not (float(y[3])>th or float(y[2])>th or float(y[6])>float(x[6])+.05 or float(y[7])>float(x[7])+.05 or de>.05 or (y[10] and max(float(y[9])-float(x[9]),float(y[10])-float(x[10]))>.5)): continue
    print(f"{k}: b {f(2)} g {f(3)}@{y[4]} br {f(6)} dl {f(7)} min {f(8)}"+(f" | W {x[9]}>{y[9]} P {x[10]}>{y[10]} n{x[11]}>{y[11]}" if y[9] else "")+(f" KON {de:.2f}" if de>.03 else ""))
