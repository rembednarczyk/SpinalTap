import sys
def r(f):
    d={}
    for l in open(f):
        v=l.split(); d[(int(v[0]),int(v[1]))]=[float(x) for x in v[2:]]
    return d
a=r(sys.argv[1]); b=r(sys.argv[2]) if len(sys.argv)>2 else a
n=['zderz','stack','stoi','najdl','trasa_stoi','trasa_najdl']
for k,h in enumerate(n): print(h, sum(v[k] for v in a.values()), sum(v[k] for v in b.values()), 'max', max(v[k] for v in a.values()), max(v[k] for v in b.values()))
for t in (10,20,30): print('przebiegi trasy stojącej >%d s'%t, sum(v[5]>t for v in a.values()), sum(v[5]>t for v in b.values()))
if b is not a:
    for k in sorted(a):
        if k in b and (b[k][0]>a[k][0] or b[k][1]>a[k][1] or b[k][3]>a[k][3]+5 or b[k][5]>12 or b[k][2]>a[k][2]+30): print(k,a[k],b[k])
