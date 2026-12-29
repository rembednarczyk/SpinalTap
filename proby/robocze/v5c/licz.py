import re,glob
B="/tmp/claude-0/s/999399459739/scratchpad/v5b/"
R={}
for n in "putkap p143 p177 p304 p319 p670 p996 turn".split():
    r=[]
    for s in ("-base",""):
        L=open(B+f"{n}-v-rad5b{s}.txt").read().splitlines()
        d=sum(float(re.search(r"dojazd ([-\d.]+)",l)[1])>=0 for l in L); p=sum(float(re.search(r"pchnieta ([\d.]+)",l)[1])>0.3 for l in L); u=sum(not re.search(r"uderzen 0",l) for l in L)
        r.append((len(L),d,p,u))
    R[n]=r; print(n,"n,dojazd,pchniete,uderza main/po",r)
