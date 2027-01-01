S="/tmp/claude-0/s/999399459739/scratchpad"
def rd(w):
    d={}; n={}
    for l in open(f"{S}/v-kop6-out-{w}.txt"):
        p=l.rstrip().split("|")
        if len(p)>=21:
            k="|".join(p[:12]); n[k]=n.get(k,0)+1
            d[k]=([float(x) for x in p[12:20]],p[20])
    return d
import statistics as st
M,R,Z=rd("main"),rd("HEAD"),rd("HEAD"); K=[k for k in Z if k in M and k in R]
print(len(M),len(R),len(Z),"wspolne",len(K))
n=[k for k in K if k[0]=="N"]; print("N",len(n),"inne niz 54de:",[k for k in n if Z[k][1]!=R[k][1]])
lim=lambda k:.05 if k.split("|")[3]=="60" else .15
g={}
for k in K:
    if k[0]=="N": continue
    p=k.split("|"); g.setdefault((p[0],p[1],p[3],p[5],p[10].split("+")[0],p[11]),[]).append(k)
for q in sorted(g):
    ks=g[q]; mx=lambda D,i:max(D[k][0][i] for k in ks); mn=lambda D,i:min(D[k][0][i] for k in ks)
    print(*q,len(ks),"max %.2f %.2f %.2f"%tuple(mx(D,0) for D in(M,R,Z)),"med %.3f %.3f %.3f"%tuple(st.median(D[k][0][0] for k in ks) for D in(M,R,Z)),"dmain %+.3f"%max(Z[k][0][0]-M[k][0][0] for k in ks),"cialo %.2f %.2f %.2f"%tuple(mn(D,3) for D in(M,R,Z)),"drugi %.2f %.2f %.2f"%tuple(mx(D,4) for D in(M,R,Z)),"calm %.2f %.2f %.2f"%tuple(mx(D,7) for D in(M,R,Z)))
for t,c in(("PONAD main+lim",lambda k:Z[k][0][0]-M[k][0][0]>lim(k)),("po przerwaniu gorzej",lambda k:Z[k][0][6]-M[k][0][6]>lim(k)),("drugi gorzej",lambda k:Z[k][0][4]-M[k][0][4]>lim(k)),("gorzej niz 54de",lambda k:Z[k][0][0]-R[k][0][0]>lim(k)),("skok>.3",lambda k:Z[k][0][0]>.3)):
    L=sorted([k for k in K if k[0]!="N" and c(k)],key=lambda k:M[k][0][0]-Z[k][0][0]); print(t,len(L))
    for k in L[:20]: print("  ",k,*(" %.3f@%.2f c%.2f d%.2f prz%.2f |"%tuple(D[k][0][i] for i in(0,1,3,4,6)) for D in(M,R,Z)))
