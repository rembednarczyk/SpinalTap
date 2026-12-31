import json
from collections import Counter
O="/tmp/claude-0/s/999399459739/scratchpad/v-przejscia-out/rog-"
A,B=[json.load(open(f"{O}{t}/v-przejscia-rog.json"))["out"] for t in("v-przejscia-main","v-przejscia")]
c=Counter()
for a,b in zip(A,B):
  k=(a[0],a[1]); c[k,"n"]+=1; c[k,"main nie"]+=a[6] is None; c[k,"po nie"]+=b[6] is None; c[k,"gorzej"]+=a[6] is not None and b[6] is None; c[k,"lepiej"]+=a[6] is None and b[6] is not None
for k,v in sorted(c.items()): print(k,v)
print("GORZEJ"); [print(a[:8],"->",b[6:]) for a,b in zip(A,B) if a[6] is not None and b[6] is None]
print("OBA/PO", Counter((b[0],b[1],b[7],b[8],b[9]) for b in B if b[6] is None).most_common(15)); print("MAIN", Counter((b[0],b[1],b[7],b[8],b[9]) for b in A if b[6] is None).most_common(8))
