import json,sys,math
# slizg z calych petli i sredni poslizg stojacej stopy wzdluz drogi (cm/m)
for f in sys.argv[1:]:
  d=json.load(open(f))
  for k,v in d.items():
    p=k.split('-')
    if len(p)!=3 or not p[1].isdigit(): continue
    h=math.radians(int(p[1]));sp=float(p[2]);R=v['rows'];dt=R[1][0]-R[0][0]
    out=[]
    S=[];A=[]
    for i in range(1,len(R)):
      best=None
      for b in (3,4,5,6):
        dx=R[i][2+b*3]-R[i-1][2+b*3]+math.sin(h)*sp*dt; dz=R[i][4+b*3]-R[i-1][4+b*3]+math.cos(h)*sp*dt
        m=math.hypot(dx,dz)
        if best is None or m<best[0]: best=(m,dx*math.sin(h)+dz*math.cos(h))
      S.append(best[0]);A.append(best[1])
    # okres petli z autokorelacji wysokosci stopy
    y=[r[2+3*3+1] for r in R];n=len(y)
    per=min(range(int(.6/dt),int(2.6/dt)),key=lambda q:sum((y[i]-y[i+q])**2 for i in range(n-q))/(n-q))
    m=(len(S)//per)*per
    print(f.split('/')[-1],k,'okres %.2f s'%(per*dt),'3s: %.1f'%(100*sum(S[:int(3/dt)])/(3*sp)),'cale petle: %.1f'%(100*sum(S[:m])/(m*dt*sp)),'wzdluz %.1f'%(100*sum(A[:m])/(m*dt*sp)))
