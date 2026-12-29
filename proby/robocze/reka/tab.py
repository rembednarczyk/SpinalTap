import json,sys
d=json.load(open(sys.argv[1]))
C=sorted({k.split(' ')[0] for k in d},key=lambda c:list(d).index(c+' prone'))
S=[('prone','leza',60,80),('prone','upad',5,60),('prone','wst.25',80,88),('prone','wst',88,172),('knocked','1.pow',0,130),('twice','2.pow',99,229),('back','plecy',45,200),('again','znowu',30,180),('dead2','zab',105,165)]
print(' '*14+''.join(s[1].center(12) for s in S)); f=lambda x:f"{x*100:5.1f}"
for c in C:
  print(c.ljust(14)+' '.join('/'.join(f(min(r['low'][h] for r in d[f'{c} {w}'][a:b])) for h in(0,1)) for w,_,a,b in S))
