import itertools
def col(h): return 'c' if h>.82 else 'p' if h>.66 else 'g' if h>.5 else 'w'
want={(7,0):'c',(7,1):'c',(7,2):'c',(7,3):'c',(60,0):'p',(60,1):'p',(60,2):'p',(209,0):'w',(209,1):'w',(209,2):'w',(215,0):'p',(215,1):'p',(255,0):'g',(255,1):'g',(133,0):'w',(133,1):'w',(133,2):'w',(133,3):'w',(133,4):'w',(133,5):'w',(199,0):'pw',(199,1):'pw'}
best=[]
for m in (101,103,97,107,109,113,89):
  for b in range(1,12):
    for a in range(1,m):
      for k in range(m):
        s=sum(col(((bin*a+c*b+k)%m)/m)in w for (bin,c),w in want.items())
        # rozkład po binach
        if s==len(want): best.append((s,m,b,a,k,[round(sum(col(((x*a+c*b+k)%m)/m)==q for x in range(256) for c in range(5))/1280,2) for q in 'cpgw'],''.join(col(((199*a+c*b+k)%m)/m) for c in range(3)),''.join(col(((133*a+c*b+k)%m)/m) for c in range(11)),''.join(col(((86*a+c*b+k)%m)/m) for c in range(3))))
print(len(best));print(*best[:12],sep='\n')
op=[(7,range(4)),(60,range(3)),(209,range(3)),(215,range(3)),(255,range(2)),(133,(0,1,2,4,5)),(199,(0,))]
sh=[]
for a in range(1,101):
  for k in range(101):
    if all(((bi*a+c*37+k)%101)/101<.8 for bi,r in op for c in r): sh.append((a,k,''.join('X' if ((133*a+c*37+k)%101)/101>=.8 else '.' for c in range(11))))
print(len(sh),sh[:12])
