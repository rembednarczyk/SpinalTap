#!/bin/bash
# nogi2-mut.sh <file> <test> [sed...]: probe output per mutation, max joint difference against the first
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/nogi; F=$1; T=$2; shift 2
cp $F $S/nogi2-mut.bak; trap 'cp $S/nogi2-mut.bak $F' EXIT
$S/nogi2-d.sh $T | grep -E "Tests|#"; cp $S/nogi2-d.txt $S/nogi2-m0.txt
for m in "$@"; do python3 - "$F" "$m" <<'P'
import sys
f,m=sys.argv[1:];a,b=m.split('=>');s=open(f).read();assert s.count(a)==1,(s.count(a),a);open(f,'w').write(s.replace(a,b))
P
echo "== $m"; $S/nogi2-d.sh $T | grep -E "Tests|#"; cp $S/nogi2-mut.bak $F
python3 - <<'P'
S='/tmp/claude-0/s/999399459739/scratchpad/';import math
best=[]
for a,b in zip(open(S+'nogi2-m0.txt'),open(S+'nogi2-d.txt')):
    if '|' not in a: continue
    n,x=a.split('|');y=b.split('|')[1];x=list(map(float,x.split()));y=list(map(float,y.split()))
    best.append((max(math.dist(x[i:i+3],y[i:i+3]) for i in range(0,len(x),3)),n))
best.sort(reverse=True);print(sum(b[0]>.005 for b in best),'of',len(best),[(round(100*d,1),n.strip()) for d,n in best[:6]])
P
done
