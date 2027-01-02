import json,sys,math
# obr5.py plik: obrot, na but (L,P): szczyt [cm], najnizej gdy >2 cm/kl, droga przy ziemi (<1 cm) na 90 st., koniec ostatniego kroku po zatrzymaniu, maks/kl
for f in sys.argv[1:]:
 d=json.load(open(f));fpsn=None
 for k,v in d.items():
  if not k.startswith('kucki-obrot') or k=='kucki-obrot-i-krok': continue
  R=v['rows'];dt=R[1][0]-R[0][0]
  turn=sum(abs(b[1]-a[1]) for a,b in zip(R,R[1:]))*57.2958
  stop=max(R[i][0] for i in range(1,len(R)) if abs(R[i][1]-R[i-1][1])>.0015)
  o=[]
  for s in (0,1):
    m=lambda i,j:100*math.dist(R[i][2+j*3:5+j*3],R[i-1][2+j*3:5+j*3])
    hz=lambda i,j:100*math.hypot(R[i][2+j*3]-R[i-1][2+j*3],R[i][4+j*3]-R[i-1][4+j*3])
    hi=max(r[-2+s] for r in R);n=len(R);lim=2*dt*60
    low=min([(min(R[i][-2+s],R[i-1][-2+s]),R[i][0]) for i in range(1,n) if min(hz(i,3+s),hz(i,5+s))>lim] or [(99,0)])
    low1=min([(R[i][-2+s],R[i][0]) for i in range(1,n) if min(hz(i,3+s),hz(i,5+s))>lim] or [(99,0)])
    way=sum(min(hz(i,3+s),hz(i,5+s)) for i in range(1,n) if R[i][-2+s]<1 )
    end=max([R[i][0] for i in range(1,n) if m(i,3+s)>.3] or [0])
    o.append("szczyt %4.1f nisko %4.1f@%.2f (%.1f) ziemia/90 %4.1f koniec %+.3f maks st %.1f kol %.1f dno %.1f"%(hi,low[0],low[1],low1[0],way/turn*90,end-stop,max(m(i,3+s) for i in range(1,n)),max(m(i,1+s) for i in range(1,n)),min(r[-2+s] for r in R)))
  print(f.split('/')[-1],k.ljust(18),"L",o[0],"\n"+" "*28+"P",o[1])
