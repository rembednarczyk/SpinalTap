import re,sys
S='/tmp/claude-0/s/999399459739/scratchpad/rece5/'
def rd(f):
    d={}
    for l in open(S+f):
        k,v=l.split(': ',1); d[k]=[[*map(int,re.search(r'tyl (-?\d+) \((-?\d+)\.\.(-?\d+)\) bok (-?\d+).*odst (\d+) max (\d+) wciele (\d+)/(\d+) skok (\d+)',x).groups())] for x in v.split(' | ')]
    return d
m=rd('dl-main.txt'); ps=[rd(f) for f in sys.argv[1:]]
for k in sorted(ps[-1]):
    f=lambda x:' | '.join(f"{a[0]}({a[1]}..{a[2]}) o{a[4]} w{a[6]}/{a[7]} s{a[8]}" for a in x) if x else '-'
    print(f"{k:18s} MAIN {f(m.get(k)):58s} "+'  PO '.join(f(p.get(k)) for p in ps))
