import statistics as st,sys
S="/tmp/claude-0/s/999399459739/scratchpad"
def rd(w):
    d={}
    try:
        for l in open(f"{S}/v-kop7-g-{w}.txt"):
            p=l.rstrip().split("|"); k="|".join(p[:12])
            while k in d: k+="'"
            d[k]=([float(x) for x in p[12:20]],p[20])
    except FileNotFoundError: pass
    return d
M,B,Z=rd("main"),rd("baza"),rd("HEAD")
print(len(M),len(B),len(Z))
for s in ("ID-lekkie","ID-wolno","ID-ziemia","ID-jab","ID-sam"):
    K=[k for k in Z if k.startswith(s) and k in B]; print(s,len(K),"inne niz baza",[k for k in K if Z[k][1]!=B[k][1]])
for k in Z: B.setdefault(k,([9]*8,""))
K=[k for k in Z if k in M and k in B and not k.startswith("ID")]
lim=lambda k:.05 if k.split("|")[3]=="60" else .15
g={}
for k in K:
    p=k.split("|"); g.setdefault((p[0],p[1],p[2],p[3],p[5],p[10].split("+")[0],p[11].strip("'")),[]).append(k)
for q in sorted(g):
    ks=g[q]; mx=lambda D,i:max(D[k][0][i] for k in ks); mn=lambda D,i:min(D[k][0][i] for k in ks)
    print(*q,len(ks),"max %.2f %.2f %.2f"%tuple(mx(D,0) for D in(M,B,Z)),"med %.3f %.3f %.3f"%tuple(st.median(D[k][0][0] for k in ks) for D in(M,B,Z)),"dmain %+.3f"%max(Z[k][0][0]-M[k][0][0] for k in ks),"stopa %.2f %.2f %.2f"%tuple(mn(D,2) for D in(M,B,Z)),"cialo %.2f %.2f %.2f"%tuple(mn(D,3) for D in(M,B,Z)),"drugi %.2f %.2f %.2f"%tuple(mx(D,4) for D in(M,B,Z)))
for t,c in(("PONAD main+lim",lambda k:Z[k][0][0]-M[k][0][0]>lim(k)),("po przerwaniu gorzej",lambda k:Z[k][0][6]-M[k][0][6]>lim(k)),("drugi gorzej",lambda k:Z[k][0][4]-M[k][0][4]>lim(k)),("gorzej niz baza",lambda k:Z[k][0][0]-B[k][0][0]>lim(k)),("cialo nizej o 3cm niz main",lambda k:Z[k][0][3]<M[k][0][3]-.03 and Z[k][0][3]<-.03),("skok>.3",lambda k:Z[k][0][0]>.3)):
    L=sorted([k for k in K if c(k)],key=lambda k:M[k][0][0]-Z[k][0][0]); print(t,len(L))
    for k in L[:22]: print("  ",k,*(" %.3f@%.2f s%.2f c%.2f d%.2f prz%.2f |"%tuple(D[k][0][i] for i in(0,1,2,3,4,6)) for D in(M,B,Z)))
