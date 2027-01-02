import json,sys,math
# slad.py plik ruch bok(0/1) [n]: na klatke: wysokosc buta, poslizg kostki i palcow (wzdluz, w poprzek drogi) cm
v=json.load(open(sys.argv[1]))[sys.argv[2]];R=v['rows'];p=sys.argv[2].split('-');h=math.radians(int(p[1]));sp=float(p[2]);dt=R[1][0]-R[0][0]
s=int(sys.argv[3]);N=int(sys.argv[4]) if len(sys.argv)>4 else 100
for i in range(1,N):
  o="%3d but %4.1f"%(i,100*R[i][-2+s]) if abs(R[i][-2+s])<.3 and max(abs(r[-1]) for r in R)<1 else "%3d but %4.1f"%(i,R[i][-2+s])
  for b in (3+s,5+s):
    dx=R[i][2+b*3]-R[i-1][2+b*3]+math.sin(h)*sp*dt; dz=R[i][4+b*3]-R[i-1][4+b*3]+math.cos(h)*sp*dt
    o+=" | %5.1f %5.1f wys %5.1f poz %5.1f %5.1f"%(100*(dx*math.sin(h)+dz*math.cos(h)),100*(dx*math.cos(h)-dz*math.sin(h)),100*R[i][3+b*3],100*R[i][2+b*3],100*R[i][4+b*3])
  print(o)
