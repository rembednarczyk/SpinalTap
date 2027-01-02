import json,sys,math
# kv.py plik ruch [od do]: predkosci w swiecie (cm/kl) kostek i kolan w zatrzymaniu
R=json.load(open(sys.argv[1]))[sys.argv[2]]['rows'];p=sys.argv[2].split('-');s=1.2+float(p[2]);h=math.radians(int(p[1]));o=float(p[3]);dt=R[1][0]-R[0][0]
a,b=map(float,sys.argv[3:5]) if len(sys.argv)>4 else (-.05,.3)
def sp(t):
  if not o: return 1.75 if t<s-1e-9 else 0
  k=min(1,max(0,(t-s)/o));return 1.75*(1-k*k*(3-2*k))
for i in range(1,len(R)):
  if a-1e-6<=R[i][0]-s<=b:
    print("%+.3f v%.2f"%(R[i][0]-s,sp(R[i][0])),*["%s %5.1f %5.1f %5.1f"%(n,*[100*(R[i][2+j*3+q]-R[i-1][2+j*3+q]+(math.sin(h),0,math.cos(h))[q]*sp(R[i][0])*dt) for q in range(3)]) for n,j in (("LKn",1),("LAn",3),("RKn",2),("RAn",4))],R[i][-2:])
