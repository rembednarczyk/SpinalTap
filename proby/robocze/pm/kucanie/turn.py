import json,sys,math
# turn.py plik ruch od do: wokol obrotu: yaw, kat stop wzgledem bioder, ruch stop na klatke
d=json.load(open(sys.argv[1]));R=d[sys.argv[2]]['rows'];a,b=map(float,sys.argv[3:5])
deg=57.2958;u=lambda v:(v+180)%360-180
base={}
for f,i in(("L",3),("R",4)):
    r=R[0];base[f]=math.atan2(r[2+i*3],r[4+i*3])*deg-r[1]*deg
p=None
for r in R:
    s="%.3f yaw %4.0f"%(r[0],r[1]*deg)
    for f,i,k in(("L",3,1),("R",4,2)):
        x,y,z=r[2+i*3:5+i*3];an=math.atan2(x,z)*deg
        s+=" | %s stopa za biodrami %4.0f wys %3.0f"%(f,u(r[1]*deg+base[f]-an),100*y)
        if p: s+=" ruch %4.1f kol %4.1f"%(100*math.dist(p[2+i*3:5+i*3],(x,y,z)),100*math.dist(p[2+k*3:5+k*3],r[2+k*3:5+k*3]))
    p=r
    if a<=r[0]<=b: print(s)
