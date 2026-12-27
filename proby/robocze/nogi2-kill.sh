#!/bin/bash
# nogi2-kill.sh "<file>|<tests>|<a=>b>" ... : which tests fall
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/nogi; C=packages/engine/src/renderer
for x in "$@"; do IFS='|' read -r f t _ <<< "$x"; m="${x#*|*|}"; cp $C/$f $S/nogi2-k.bak
python3 - "$C/$f" "$m" <<'P'
import sys
f,m=sys.argv[1:];a,b=m.split('=>',1) if '==>>' not in m else m.split('==>>');s=open(f).read();assert s.count(a)==1,(s.count(a),a);open(f,'w').write(s.replace(a,b))
P
echo "== $m"; N=5 $S/nogi2-d.sh $(for i in $t; do echo packages/engine/test/$i.test.ts; done) | cut -c1-170; cp $S/nogi2-k.bak $C/$f; done
