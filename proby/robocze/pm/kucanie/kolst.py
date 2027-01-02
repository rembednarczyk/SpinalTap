import json,sys,math
# kolst.py plik: 48 zatrzyman: najwieksza zmiana predkosci stawu [cm/kl] i predkosc, od zatrzymania
J="Hips LKn RKn LAn RAn".split()
for f in sys.argv[1:]:
  res={}
  for t,v in json.load(open(f)).items():
    if not t.startswith('stoj'): continue
    p=t.split('-');s=1.2+float(p[2]);R=v['rows'];dt=R[1][0]-R[0][0];sc=60*dt
    i0=next(i for i,r in enumerate(R) if r[0]>=s-1e-6)
    for j,n in enumerate(J):
      h=math.radians(int(p[1]));o=float(p[3])
      def sp(t):
        if not o: return 1.75 if t<s-1e-9 else 0
        k=min(1,max(0,(t-s)/o));return 1.75*(1-k*k*(3-2*k))
      V=[[100*(R[i][2+j*3+a]-R[i-1][2+j*3+a]+(math.sin(h),0,math.cos(h))[a]*sp(R[i][0])*dt) for a in range(3)] for i in range(1,len(R))]
      for i in range(max(1,i0-3),len(V)):
        res.setdefault(n,[]).append((math.dist(V[i],V[i-1]),math.hypot(*V[i])-math.hypot(*V[i-1]),t,round(R[i+1][0]-s,3)))
  for n,q in res.items():
    per={}
    for a,b,t,w in q:
      if a>per.get(t,(0,))[0]: per[t]=(a,t,w)
    top=sorted(per.values(),reverse=True)
    sk=max(abs(b) for a,b,_,_ in q)
    print(f.split('/')[-1],n,"wekt maks %.1f"%top[0][0],"skal %.1f"%sk,"ponad5: %d/48"%sum(a>5 for a,_,_ in top),[("%.1f"%a,t,w) for a,t,w in top[:6]])
