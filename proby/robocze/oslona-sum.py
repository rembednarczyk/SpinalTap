import re,sys,collections
# oslona-sum.py <plik> [prog]: wiersze ponad prog i najgorsze na rodzaj
rows=[]
for l in open(sys.argv[1]):
    m=re.match(r'(\w+) (\w+) (\d+) (.*?): hips ([\d.]+) head ([\d.]+)',l)
    if m: rows.append((m[1],m[2],int(m[3]),m[4],float(m[5]),float(m[6])))
g=collections.defaultdict(list)
for f,w,fps,n,h,d in rows: g[(re.sub(r'@[\d.]+','@*',n),fps)].append((max(h,d),h,d,f,w,n))
for k,v in g.items():
    b=max(v); print(f"{k[1]} {k[0]:34s} n={len(v):3d} hips {max(x[1] for x in v):.3f} head {max(x[2] for x in v):.3f}  worst {b[3]} {b[4]} {b[5]}")
