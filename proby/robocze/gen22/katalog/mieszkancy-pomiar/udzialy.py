# Udziały poziomów: sumy, ludzie na kafel, rozrzut losowania warstwowego. Bez repo, czysta arytmetyka.
import random, json
N=["brak","1","2","3","4"]
T={ # miejsce: (godziny D, godziny N, liczba przy limicie 32: dzień 12:00, noc 21:00), udziały
"Deptak Krakowskie":("evening",1.0,[36,12,32,16,4],[26,14,34,17,9]),
"Stare Miasto":("evening",1.0,[40,20,28,9,3],[26,30,30,10,4]),
"Boczne ulice Krakowskiego (Shinsekai 7)":("nightlife",.6,[38,22,28,10,2],[24,26,32,13,5]),
"Alchemia (galeria, food hall, plac)":("market",1.0,[34,20,34,10,2],[26,24,36,10,4]),
"Podzamcze i Ruska":("street",.7,[42,30,22,5,1],[30,38,25,6,1]),
"Nabrzeże":("docks",.6,[24,20,20,35,1],[26,26,18,29,1]),
"Niecała (kliniki)":("street",.4,[38,8,32,16,6],[36,12,32,18,2]),
"Chopina (sądy, urzędy)":("street",.4,[44,6,28,12,10],[40,12,30,12,6]),
"Dolina Czechówki (mieszkalna)":("street",.4,[46,22,26,5,1],[42,26,26,5,1]),
"Podwale (straż, szkoły, biura)":("street",.4,[40,16,28,15,1],[36,20,28,15,1])}
H={"evening":(.7,1.0),"nightlife":(.6,1.0),"market":(.9,1.0),"street":(.8,.7),"docks":(.7,0)}
R={1:(35,40,25),2:(25,40,35),3:(30,40,30),4:(10,25,65)}
G=.6180339887; G2=.7548776662; G3=.5698402910
def lvl(u,t):
  c=0
  for i,x in enumerate(t):
    c+=x/100
    if u<c-1e-12: return i
  return 4
def siz(l,v):
  if l==0: return None
  c=0
  for i,x in enumerate(R[l]):
    c+=x/100
    if v<c-1e-12: return i
  return 2
for r in R.values(): assert sum(r)==100
if __name__=="__main__":
  for k,(p,sh,d,n) in T.items():
    assert sum(d)==100 and sum(n)==100,k
    big=lambda t:sum(t[l]*R[l][0]/100 for l in R)
    a=round(32*sh*H[p][0]); b=round(32*sh*H[p][1])
    print(f"| {k} | {' / '.join(map(str,d))} | {' / '.join(map(str,n))} | {a} / {b} | {round(6*sh*H[p][0])} / {round(6*sh*H[p][1])} | {big(d):.0f} / {big(n):.0f}% |")
  rnd=random.Random(1)
  t=T["Stare Miasto"][3]
  for n in (4,6,18,32):
    for name in ("niezależne","warstwowe"):
      bl=[];alln=[];nobig=0;K=20000;err=0
      for _ in range(K):
        a,b=rnd.random(),rnd.random()
        ls=[]
        for i in range(n):
          u,v=(rnd.random(),rnd.random()) if name=="niezależne" else ((a+i*G2)%1,(b+i*G3)%1)
          l=lvl(u,t); ls.append((l,siz(l,v)))
        c=sum(1 for l,_ in ls if l==0); bl.append(c)
        nobig+=not any(s==0 for _,s in ls)
      bl.sort()
      print(n,name,"bez wszczepu 5-95%:",bl[K//20],bl[-K//20],"| ani jednej dużej:",f"{100*nobig/K:.1f}%")
