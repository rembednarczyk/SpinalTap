# an4.py <wersja>: sondy drugiej kontroli, main | rodzic | nowa
import glob,sys
S="/tmp/claude-0/s/999399459739/scratchpad"; v=sys.argv[1]
rd=lambda ps:{"|".join(l.split("|")[:11]):[float(x) for x in l.rstrip().split("|")[11:17]] for p in ps for l in open(p) if l.count("|")>=16}
for n,a in(("hit",lambda r:[f"{S}/v-kop4-hit-{r}.txt"]),("all",lambda r:glob.glob(f"{S}/v-kop4-out-{r}-*.txt"))):
    M,R,Z=rd(a("main")),rd(a("rodzic")),rd([f"{S}/kop/{v}-{n}.txt"]); K=[k for k in Z if k in M and k in R]
    print(n,len(M),len(Z),len(K)); lim=lambda k:.05 if "|60|" in k else .15
    for t,c in(("ponad zgode",lambda k:Z[k][0]-M[k][0]>lim(k)),("stopa >2 cm nizej niz main i <-5",lambda k:Z[k][2]<M[k][2]-.02 and Z[k][2]<-.05),("drugi inny",lambda k:Z[k][4]-R[k][4]>.01)):
        L=sorted([k for k in K if c(k)],key=lambda k:M[k][0]-Z[k][0]); print(" ",t,len(L))
        for k in L[:14]: print("   ",k,*("%.3f@%.2f st%.3f c%.3f"%tuple(X[k][:4]) for X in(M,R,Z)))
