S="/tmp/claude-0/s/999399459739/scratchpad"
def rd(w):
    d={}
    try:
        for l in open(f"{S}/v-kop7-sim-{w}.txt"):
            if l.startswith("BLAD"): print(w,l[:200]); continue
            p=l.split("#")[0].split("|"); d[p[0]]=([float(x) for x in p[1:5]],l.rstrip().split("#")[1])
    except FileNotFoundError: pass
    return d
M,B,Z=rd("main"),rd("baza"),rd("HEAD"); print(len(M),len(B),len(Z)); R=M or B
def grp(k): p=k.split(); return (p[1],p[2],"hit" if "hit" in k else "stop" if "stop" in k else "dalej")
g={}
for k in Z:
    if k in R: g.setdefault(grp(k),[]).append(k)
for q in sorted(g):
    ks=g[q]; f=lambda D,i,fn:fn([D[k][0][i] for k in ks if k in D] or [0])
    print(*q,len(ks),"max %.2f %.2f %.2f"%tuple(f(D,0,max) for D in(M,B,Z)),"cialo %.2f %.2f %.2f"%tuple(f(D,2,min) for D in(M,B,Z)))
for n,D in(("main",M),("baza",B)):
    L=sorted([k for k in Z if k in D and Z[k][0][0]-D[k][0][0]>(.05 if k.split()[1]=="60" else .1)],key=lambda k:D[k][0][0]-Z[k][0][0]); print("gorzej niz",n,len(L))
    for k in L[:25]: print("  ",k,"%.3f -> %.3f@%.2f"%(D[k][0][0],Z[k][0][0],Z[k][0][1]),"cialo %.2f -> %.2f"%(D[k][0][2],Z[k][0][2]),"land",Z[k][0][3],Z[k][1])
L=sorted([k for k in Z if k in R and Z[k][0][2]<R[k][0][2]-.04],key=lambda k:Z[k][0][2]-R[k][0][2]); print("glebiej",len(L))
for k in L[:12]: print("  ",k,"%.3f -> %.3f"%(R[k][0][2],Z[k][0][2]),Z[k][1])
