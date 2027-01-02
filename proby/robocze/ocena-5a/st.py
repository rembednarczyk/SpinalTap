import json,sys
for f in sys.argv[1:]:
    D=json.load(open(f));print(f.split("/")[-1])
    for t,v in D.items():
        d=float(t.split("-")[2]);s=1.2+d;R=[r for r in v["rows"] if s-.02<=r[0]<=s+.45];y=[r[3]*100 for r in R]
        # najwiekszy wzrost bioder po poczatku zatrzymania, najwiekszy skok na klatke
        up=max(max(y[i:])-y[i] for i in range(12));dn=max(abs(y[i+1]-y[i]) for i in range(len(y)-1))
        print(t.ljust(12),"w gore %.1f cm  max/klatke %.1f |"%(up,dn),*[round(a) for a in y[:16]])
