import sys,collections
S="/tmp/claude-0/s/999399459739/scratchpad"
D={}
P={'main':'v-kop3-out-main.txt','rodzic':'v-kop3-out-zmiana.txt','zmiana':'kop/'+sys.argv[1]}
for r in("main","rodzic","zmiana"):
    d={}
    for l in open(S+'/'+P[r]):
        p=l.rstrip("\n").split("|"); d["|".join(p[:10])]=p[10:]
    D[r]=d
keys=[k for k in D["zmiana"] if k in D["main"] and k in D["rodzic"]]
g=collections.defaultdict(list)
for k in keys:
    p=k.split("|"); g[(p[0],p[1],p[2],p[3],p[4],p[5])].append(k)
f=lambda r,k,i=0: float(D[r][k][i])
print("n",len(keys),{r:len(D[r]) for r in D})
print("grupa: max skok main rodzic zmiana | najw. pogorszenie vs main, vs rodzic | reach min, low min, calm w ciosie, left max, swingLeft, ms")
for a,ks in sorted(g.items()):
    dm=max(ks,key=lambda k:f("zmiana",k)-f("main",k)); dr=max(ks,key=lambda k:f("zmiana",k)-f("rodzic",k))
    print(*a,len(ks),"|",*("%.3f"%max(f(r,k) for k in ks) for r in D),"|","%+.3f %s"%(f("zmiana",dm)-f("main",dm),"".join(dm.split("|")[6:])),"%+.3f %s"%(f("zmiana",dr)-f("rodzic",dr),"".join(dr.split("|")[6:])),
      "| reach",*("%.2f"%min(f(r,k,3) for k in ks) for r in D),"low",*("%.2f"%min(f(r,k,2) for k in ks) for r in D),"w",*("%.2f"%max(f(r,k,4) for k in ks) for r in D),"left",*("%.2f"%max(f(r,k,5) for k in ks) for r in D),"sw",max(D["zmiana"][k][6] for k in ks),"ms",*("%.3f"%(sum(f(r,k,7) for k in ks)/len(ks)) for r in D), "endrozne",sum(D["zmiana"][k][8]!=D["rodzic"][k][8] for k in ks))
print("gorzej od main ponad zgode:")
for k in keys:
    lim=.05 if "|60|" in k else .15
    if f("zmiana",k)-f("main",k)>lim: print(k,*(D[r][k][0]+"@"+D[r][k][1] for r in D))
print("gorzej od rodzica >0.02:")
for k in keys:
    if f("zmiana",k)-f("rodzic",k)>.02: print(k,*(D[r][k][0]+"@"+D[r][k][1] for r in D))
print("najwieksze zmiana:")
for k in sorted(keys,key=lambda k:-f("zmiana",k))[:14]: print(k,*(D[r][k][0]+"@"+D[r][k][1] for r in D))
print("zasieg kopniecia gorszy od rodzica >0.1:")
for k in keys:
    if f("zmiana",k,3)<f("rodzic",k,3)-.1: print(k,"reach",*(D[r][k][3] for r in D),"w",*(D[r][k][4] for r in D))
