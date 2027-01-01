import sys
def rd(f): return {l.split('|')[0].strip():l.split('|')[1].split() for l in open(f)}
m,a,b=map(rd,sys.argv[1:4])
for k in b:
    x,y=float(a[k][0]),float(b[k][0]);lx,ly=float(a[k][1]),float(b[k][1])
    if abs(x-y)>.01 or abs(lx-ly)>.02: print(k[4:].replace(' after it lands','').replace('frames a second','fps'),f'main {m[k][0]} {m[k][1]} | {x:.3f} {lx:.3f} -> {y:.3f} {ly:.3f}')
