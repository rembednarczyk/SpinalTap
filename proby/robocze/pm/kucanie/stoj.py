import json,sys
B="Hips LKn RKn LAn RAn LTo RTo Head".split()
for f in sys.argv[1:]:
    D=json.load(open(f));print(f.split("/")[-1]);tot={}
    for t,v in D.items():
        if not t.startswith("stoj"): continue
        p=t.split("-");s=1.2+float(p[2]);o=float(p[3]) if len(p)>3 else .15
        R=[r for r in v["rows"] if s-.02<=r[0]<=s+.75];n=1/(R[1][0]-R[0][0])
        V=1.75
        y=[r[3]*100 for r in R];hd=[r[2+7*3+1]*100 for r in R]
        up=max(max(y[i:])-y[i] for i in range(len(y)-1));uh=max(max(hd[i:])-hd[i] for i in range(len(y)-1))
        dn=max(abs(y[i+1]-y[i]) for i in range(len(y)-1))
        st=max(max(((v["rows"][i+1][2+j*3+a]-0) for a in (0,))) for j in (3,) for i in (0,))
        m=v["most"]
        deep=min(min(r[-2:]) for r in R)
        print(t.ljust(16),"biodra w gore %.1f glowa %.1f  max/kl %.1f deep %.1f |"%(up,uh,dn,deep),"LAn %s@%s RAn %s@%s LKn %s@%s RKn %s@%s Head %s"%tuple(x for j in ("L_Foot","R_Foot","L_LowerLeg","R_LowerLeg") for x in (m[j]["far"],m[j]["t"])) .__add__("") if 0 else "LAn {}@{} RAn {}@{} LKn {}@{} RKn {}@{} Head {}".format(*[x for j in ("L_Foot","R_Foot","L_LowerLeg","R_LowerLeg") for x in (m[j]["far"],round(m[j]["t"]-s,2))],m["C_Head"]["far"]))
