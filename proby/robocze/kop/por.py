import sys,re
S='/tmp/claude-0/s/999399459739/scratchpad/'
def r(*fs):
    d={}
    for f in fs:
        for l in open(f,encoding='utf-8'):
            m=re.match(r'(\w+ \d+ KOP.*?)\|([\d.]+)\|([\d.]+)\|(-?[\d.]+)',l)
            if m: d[m[1]]=(float(m[2]),float(m[4]))
    return d
M=r(S+'v-ldw2-main-d.txt');P=r(S+'v-ldw2-d.txt');N=r(*[S+'kop/'+x for x in sys.argv[1:]])
for k in N:
    m,p,n=[D.get(k,(float('nan'),)*2) for D in (M,P,N)]
    print(f"{k:38s} main {m[0]:.2f} r2 {p[0]:.2f} teraz {n[0]:.2f} | nisko {m[1]:.2f} {p[1]:.2f} {n[1]:.2f}{'  GORZEJ' if n[0]>m[0]+.02 and n[0]>(.15 if ' 60 ' in k else .25) else ''}")
