import json,sys,math
# kol.py plik ruch: najszybsze klatki kolan i stop, najnizsze dno
v=json.load(open(sys.argv[1]))[sys.argv[2]]['rows']
J="Hips LKn RKn LAn RAn LTo RTo Head".split();N=int(sys.argv[3]) if len(sys.argv)>3 else 4
S={j:[100*math.dist(v[i][2+k*3:5+k*3],v[i-1][2+k*3:5+k*3]) for i in range(1,len(v))] for k,j in enumerate(J)}
for j,s in S.items():
  i=max(range(len(s)),key=s.__getitem__)
  acc=max(range(1,len(s)),key=lambda q:abs(s[q]-s[q-1]))
  print(j,"maks %.1f @%.2f"%(s[i],v[i+1][0]),"[%s]"%" ".join("%.1f"%x for x in s[max(0,i-N):i+N+1]),"skok %.1f @%.2f"%(abs(s[acc]-s[acc-1]),v[acc+1][0]))
for q in(-2,-1):
  i=min(range(len(v)),key=lambda i:v[i][q]);print("but","LP"[q],"dno",v[i][q],"@%.2f"%v[i][0],[r[q] for r in v[max(0,i-4):i+5]])
