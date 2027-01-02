import json,sys,math
# ruch3.py plik...: rowny chod: biodra i glowa cm/kl i zmiana, droga podeszwy po dotknieciu (ciagle ponizej 0,5 cm), stopa/kolano maks.
J="Hips LKn RKn LAn RAn LTo RTo Head".split()
for f in sys.argv[1:]:
  d=json.load(open(f))
  for k,v in d.items():
    p=k.split('-')
    if len(p)!=3 or not p[1].isdigit() or 'rows' not in v: continue
    h=math.radians(int(p[1]));sp=float(p[2]);R=v['rows'];dt=R[1][0]-R[0][0];n=len(R)
    P=lambda i,j:R[i][2+j*3:5+j*3]
    o=[]
    for j in (0,7):
      y=[100*P(i,j)[1] for i in range(n)]
      s=[b-a for a,b in zip(y,y[1:])]
      o.append("%.2f/%.2f"%(max(map(abs,s)),max(abs(b-a) for a,b in zip(s,s[1:]))))
    hy=[100*P(i,0)[1] for i in range(n)]
    c=[]
    for side in (0,1):
      run=[];cur=0;lowf=False;air=0;toe=0
      for i in range(1,n):
        sl=min(math.hypot(P(i,b)[0]-P(i-1,b)[0]+math.sin(h)*sp*dt,P(i,b)[2]-P(i-1,b)[2]+math.cos(h)*sp*dt) for b in (3+side,5+side))*100
        air=max(air,R[i][-2+side])
        if R[i][-2+side]<.5 and R[i-1][-2+side]<.5: cur+=sl;lowf=True
        elif lowf: run.append(cur);cur=0;lowf=False
      run.append(cur)
      deep=min(r[-2+side] for r in R)
      c.append("%s: slizg %s wys %.0f dno %.1f"%("LP"[side],"/".join("%.0f"%x for x in run if x>.5),air,deep))
    mx=[max(100*math.dist(P(i,j),P(i-1,j)) for i in range(1,n)) for j in (1,2,3,4)]
    print(f"{k:16} biodra {o[0]} glowa {o[1]} sr {sum(hy)/n:.1f} | {c[0]} | {c[1]} | kol {mx[0]:.1f} {mx[1]:.1f} st {mx[2]:.1f} {mx[3]:.1f}")
