#!/bin/bash
W=/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips; S=/tmp/claude-0/s/999399459739/scratchpad
T="packages/engine/test/crouch-start.test.ts packages/engine/test/npc-blows.test.ts packages/engine/test/blow-changes.test.ts packages/engine/test/fists-stance.test.ts"
g() { grep -E "^ +× |AssertionError" $S/5a-r3-m.log | head -6; }
m() { cp $W/$1 $S/5a-r3-orig.ts; python3 - "$W/$1" "$2" "$3" <<'P'
import sys
p,a,b=sys.argv[1:]; s=open(p).read(); assert s.count(a)==1,a; open(p,'w').write(s.replace(a,b,1))
P
$S/5a-r3-test.sh $S/5a-r3-m.log $T; cp $S/5a-r3-orig.ts $W/$1; echo "== $1: $2 -> $3: $(tail -1 $S/5a-r3-m.log)"; g; }
$S/5a-r3-test.sh $S/5a-r3-m.log $T; echo "bez zmian $(tail -1 $S/5a-r3-m.log)"; g
m fist-clips.ts "stepUnder(rig, still)" "stepUnder(rig, 0)"
m melee-clips.ts "stepUnder(rig, still)" "stepUnder(rig, 0)"
m ground.ts "stepUnder(rig, still) - before" "stepUnder(rig, 0) - before"
m ground.ts "    readFoot(rig, soles, side);
    return" "    readFoot(rig, soles, 0);
    return"
echo KONIEC
