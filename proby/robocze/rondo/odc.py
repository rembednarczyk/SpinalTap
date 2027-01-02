import re,sys
def rd(p):
    o={}
    for l in open(p):
        m=re.match(r'(\d+) od .*ODC (.*)',l)
        if m: o[int(m[1])]=[float(x) for x in m[2].split()]
    return o
a,b=rd(sys.argv[1]),rd(sys.argv[2])
g="171 200 217 235 260 278 288 295".split()
print("seed",*[f"{g[i]}-{g[i+1]}" for i in range(7)],"suma")
tot=[0]*8;n=0
for s in sorted(a):
    if s not in b: continue
    da=[a[s][i+1]-a[s][i] for i in range(7)];db=[b[s][i+1]-b[s][i] for i in range(7)]
    d=[y-x for x,y in zip(da,db)];print(s,*[f"{x:.1f}>{y:.1f}" for x,y in zip(da,db)],f"{sum(d):+.1f}")
    if sum(d)==sum(d): n+=1; tot=[t+x for t,x in zip(tot,d+[sum(d)])]
print("srednia roznica",n,*[f"{t/n:+.2f}" for t in tot])
