import re,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
def L(f):
    d={}
    for l in open(S+f):
        m=re.match(r'(.*?)\s{2,}(\S+)\s+(\d+) dlon (\S+) \(>10mm: (\S+) z \d+\) przedr (\S+) skok (\S+)',l) or re.match(r'(palenie->stanie|.{16})\s*(\S+)\s+(\d+) dlon (\S+) \(>10mm: (\S+) z \d+\) przedr (\S+) skok (\S+)',l)
        d[(m[1].strip(),m[2],m[3])]=[list(map(int,m[i].split('/'))) for i in(4,5,6,7)]
    return d
a,b=L(sys.argv[1]),L(sys.argv[2])
last=''
for k in sorted(b):
    if k not in a: continue
    x,y=a[k],b[k]; o=[]
    for n,i,t,m in(('dlon',0,3,5),('przedr',2,3,6),('skok',3,12,45)):
        for s in(0,1):
            if y[i][s]>=x[i][s]+t and y[i][s]>=m: o.append(f"{n}{'LP'[s]} {x[i][s]}->{y[i][s]}")
    if o: print(*k,'|',', '.join(o))
