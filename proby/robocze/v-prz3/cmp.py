import re
S='/tmp/claude-0/s/999399459739/scratchpad/v-prz3/'
def rd(f):
    d={}
    for l in open(S+f):
        p=[x.strip() for x in l.split('|')]
        if len(p)>5: d[(p[0],p[1])]=p[2:]
    return d
a,b=rd('k3-main.txt'),rd('k3-wt.txt')
eq=0;n=0;from collections import Counter
c=Counter();worse=[];better=[]
for k in b:
    if k not in a: continue
    n+=1; g=re.split(r' (po|\d)',k[1])[0]+(' +CIOS' if 'CIOS' in k[1] and not k[1].startswith('CIOS') else '')+(' +TRAF' if 'TRAF' in k[1] and not k[1].startswith('TRAF') else '')
    if a[k]==b[k]: eq+=1;c[g,'=']+=1;continue
    f=lambda r:[float(re.search(r'-?\d+\.\d+',x).group()) for x in r[:3]]
    x,y=f(a[k]),f(b[k])
    w=y[0]>x[0]+.02 or y[1]>x[1]+.02 or y[2]<x[2]-.02
    c[g,'gorzej' if w else 'inne/lepiej']+=1
    (worse if w else better).append((k,x,y,a[k],b[k]))
print(n,'rowne',eq)
for k in sorted(c): print(k,c[k])
print('GORZEJ');[print(*r) for r in worse]
print('LEPIEJ');[print(r[0],r[1],r[2]) for r in better]
