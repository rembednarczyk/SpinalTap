import sys
def rd(f): return {l.split('|')[0].strip():l.split('|')[1].split() for l in open(f)}
a,b=rd(sys.argv[1]),rd(sys.argv[2]); n=0
for k in b:
    x,y=float(a[k][0]),float(b[k][0]); lim=.15 if '60 frames' in k else .25
    if y>lim or y>x+.005: n+=1; print(k.replace(' after it lands','').replace('frames a second','fps')[4:],f'main {x:.3f} -> {y:.3f} {b[k][2]}', 'GORZEJ' if y>x+.005 else '')
print(len(b),n)
