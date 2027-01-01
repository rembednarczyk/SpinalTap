import sys
S="/tmp/claude-0/s/999399459739/scratchpad"; n=sys.argv[1]
def rd(w):
    d={}
    try:
        for l in open(f"{S}/v-kop5-sim{n}-{w}.txt"):
            p=l.rstrip().split("|")
            if len(p)>=5: d[p[0]]=(float(p[1]),p[2],float(p[3]),p[4])
    except FileNotFoundError: pass
    return d
D=[rd(w) for w in("origin","54de6d","HEAD")]; Z=D[2]; print([len(d) for d in D])
e=(float("nan"),"-",float("nan"),"")
for k in sorted(Z): print(k.ljust(44),*("%.3f@%s l%.2f |"%D[i].get(k,e)[:3] for i in(0,1,2)),Z[k][3], "GORZEJ" if k in D[0] and Z[k][0]-D[0][k][0]>(.05 if " 60 " in k else .15) else "", "GORZEJ54" if k in D[1] and Z[k][0]-D[1][k][0]>(.05 if " 60 " in k else .15) else "")
