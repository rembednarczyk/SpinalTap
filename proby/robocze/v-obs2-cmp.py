import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
for k in b:
    if k not in a: continue
    x,y=a[k],b[k]
    if len(x)!=len(y): print(k,'dlugosc',len(x),len(y)); continue
    if x and isinstance(x[0],list): x=[v for f in x for v in f]; y=[v for f in y for v in f]
    m=max((abs(p-q) for p,q in zip(x,y)),default=0)
    if m>5e-4: print(k,round(m*1000,1),'mm')
print('porownano',len([k for k in b if k in a]))
