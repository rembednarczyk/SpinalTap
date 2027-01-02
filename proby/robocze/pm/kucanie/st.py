import json,sys
d=json.load(open(sys.argv[1]))[sys.argv[2]]['rows'];way=sys.argv[3];v=float(sys.argv[4])
B="Hips LKn RKn LAn RAn LTo RTo Head".split()
for i,r in enumerate(d[:130:3]):
    g=v*r[0]; f=lambda n:[r[2+B.index(n)*3+a]+(g if (a==0 and way=='x') or (a==2 and way=='z') else 0) for a in (0,1,2)]
    print(f"{r[0]:.2f}",*[n+" "+" ".join(f"{100*q:6.1f}" for q in f(n)) for n in ("LAn","LTo","RAn","RTo")],"hipx %.1f z %.1f y %.1f"%tuple(100*r[2+k] for k in (0,2,1)),r[-2:])
