import re
from collections import defaultdict
B="/tmp/claude-0/s/999399459739/scratchpad/v5b/"
D={}
for s in ("-base",""):
    T=defaultdict(lambda:[0,0,0,0])
    for n in "putkap p143 p177 p304 p319 p670 p996".split():
        for l in open(B+f"{n}-v-rad5b{s}.txt"):
            m=re.match(r"kat (\S+) (\S+)m r(\S+): dojazd ([-\d.]+) pchnieta ([\d.]+)",l); 
            for k in ("all "+n[0], n[:1]+" r"+m[3], n[:1]+" "+m[2]+"m r"+m[3]):
                t=T[k]; t[0]+=1; t[1]+=float(m[4])>=0; t[2]+=float(m[5])>.3; t[3]+="uderzen 0" not in l
    D[s]=T
for k in sorted(D[""]): print(k,D["-base"].get(k),D[""][k])
