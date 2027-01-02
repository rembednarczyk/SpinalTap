import json,math
K="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/"
A,B=[json.load(open(K+f)) for f in("dzis60.json","nowe60.json")]
for t in B:
    if "rows" not in B[t]: continue
    print(t,*["%s %s>%s@%s"%(b[2:],A[t]["most"][b]["far"] if t in A else "-",B[t]["most"][b]["far"],B[t]["most"][b]["t"]) for b in("C_Hips","L_LowerLeg","R_LowerLeg","L_Foot","R_Foot")],"deep",A.get(t,{}).get("deep"),B[t]["deep"])
N="Hips LKn RKn LAn RAn LTo RTo Head".split()
P=lambda r,n:r[2+N.index(n)*3:5+N.index(n)*3]
# skok predkosci (szarpniecie): zmiana przesuniecia miedzy klatkami
for t in("kucki-osiem","kucki-zmiana-boki","kucki-zmiana-przod-tyl","kucki-zmiana-skos","kucki-obrot-i-krok","kucki-celowanie","kucki-straznik","kucki-w-dol-i-w-gore"):
    for nm,D in(("dz",A),("no",B)):
        R=D[t]["rows"];o=[]
        for n in("Hips","LKn","RKn","LAn","RAn"):
            m=max((100*math.dist([P(R[i+1],n)[k]-P(R[i],n)[k] for k in range(3)],[P(R[i],n)[k]-P(R[i-1],n)[k] for k in range(3)]),R[i][0]) for i in range(1,len(R)-1));o.append("%s %.1f@%.2f"%(n,*m))
        print(t,nm,*o)
