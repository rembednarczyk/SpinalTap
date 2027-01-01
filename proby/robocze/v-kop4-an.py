import glob,collections
S="/tmp/claude-0/s/999399459739/scratchpad"
D={r:{"|".join(l.split("|")[:11]):[float(x) for x in l.split("|")[11:]] for p in glob.glob(f"{S}/v-kop4-out-{r}-*.txt") for l in open(p) if l.count("|")==17} for r in("main","rodzic","zmiana")}
Z,M,R=D["zmiana"],D["main"],D["rodzic"]; ks=[k for k in Z if k in M and k in R]
print({r:len(D[r]) for r in D},"wspolne",len(ks))
g=collections.defaultdict(list)
for k in ks:
    p=k.split("|"); g[p[0],p[1],p[2],p[3],p[4],p[5],p[10].split("+")[0]].append(k)
def tab(i,f): return " / ".join("%.3f"%f(D[r][k][i] for k in ks_) for r in("main","rodzic","zmiana"))
for a,ks_ in sorted(g.items()):
    dm=max(Z[k][0]-M[k][0] for k in ks_); dr=max(Z[k][0]-R[k][0] for k in ks_)
    print(*a,len(ks_),"| skok",tab(0,max),"| dmain %+.3f drodzic %+.3f"%(dm,dr),"| stopa",tab(2,min),"| cialo",tab(3,min),"| drugi",tab(4,max),"stopa2",tab(5,min))
def show(t,c,key=lambda k:0):
    L=sorted([k for k in ks if c(k)],key=key); print(t,len(L))
    for k in L[:25]: print("  ",k,*("%.3f@%.2f st%.3f c%.3f 2:%.3f st2 %.3f"%tuple(D[r][k][:6]) for r in("main","rodzic","zmiana")))
lim=lambda k:.05 if "|60|" in k else .15
show("PONAD ZGODE vs main",lambda k:Z[k][0]-M[k][0]>lim(k),lambda k:M[k][0]-Z[k][0])
show("gorzej od rodzica >0.02",lambda k:Z[k][0]-R[k][0]>.02,lambda k:R[k][0]-Z[k][0])
show("stopa nizej niz rodzic >0.02",lambda k:Z[k][2]<R[k][2]-.02,lambda k:Z[k][2]-R[k][2])
show("cialo nizej niz rodzic >0.03",lambda k:Z[k][3]<R[k][3]-.03,lambda k:Z[k][3]-R[k][3])
show("drugi przewrot inny niz rodzic >0.002",lambda k:abs(Z[k][4]-R[k][4])>.002 or abs(Z[k][5]-R[k][5])>.002)
show("D inne niz rodzic",lambda k:k[0]=="D" and Z[k][:4]!=R[k][:4])
show("najwieksze zmiana",lambda k:True,lambda k:-Z[k][0])
