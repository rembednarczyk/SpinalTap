#!/bin/bash
# nogi3-mut.sh "<tests>" "<a==>>b>" ... on cut-blow.ts (F= other file)
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/nogi; F=${F:-packages/engine/src/renderer/clips/cut-blow.ts}; t=$1; shift
cp $F $S/nogi3-m.bak
for m in "$@"; do python3 -I - "$F" "$m" <<'P' || { cp $S/nogi3-m.bak $F; continue; }
import sys
f,m=sys.argv[1:];a,b=m.split('==>>');s=open(f).read();assert s.count(a)==1,(s.count(a),a);open(f,'w').write(s.replace(a,b))
P
echo "== $m"; VITEST_MAX_WORKERS=2 timeout 500 pnpm exec vitest run $(for i in $t; do [[ $i == */* ]] && echo $i || echo packages/engine/test/$i.test.ts; done) ${K:+-t "$K"} 2>&1 | grep -E "^ +×|Error:|Tests " | cut -c1-${W:-190} | tail -${N:-9}; cp $S/nogi3-m.bak $F; done
