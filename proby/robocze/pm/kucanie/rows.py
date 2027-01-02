import json,sys
d=json.load(open(sys.argv[1]))[sys.argv[2]]['rows'];a,b=float(sys.argv[3]),float(sys.argv[4])
B="Hips LKn RKn LAn RAn LTo RTo Head".split()
for r in d:
    if a<=r[0]<=b: print(f"{r[0]:.3f} yaw {r[1]*57.3:4.0f}",*[n+" "+" ".join(f"{100*r[2+B.index(n)*3+k]:5.0f}" for k in (0,1,2)) for n in ("Hips","LKn","LAn","RKn","RAn")],r[-2:])
