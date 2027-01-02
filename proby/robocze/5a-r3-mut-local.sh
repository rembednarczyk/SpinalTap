#!/bin/bash
# psuje kopię po kolei i puszcza testy
W=/home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips; S=/tmp/claude-0/s/999399459739/scratchpad
T="packages/engine/test/crouch-start.test.ts packages/engine/test/crouch-parts.test.ts packages/engine/test/fists-stance.test.ts"
m() { cp $W/$1 $S/5a-r3-orig.ts; python3 - "$W/$1" "$2" "$3" <<'P'
import sys
p,a,b=sys.argv[1:]; s=open(p).read(); assert s.count(a)>=1,a; open(p,'w').write(s.replace(a,b,1))
P
$S/5a-r3-test.sh $S/5a-r3-m.log $T; cp $S/5a-r3-orig.ts $W/$1; echo "== $1: $2 -> $3: $(tail -1 $S/5a-r3-m.log)"; grep -E "^ +× |AssertionError" $S/5a-r3-m.log | head -4; }
$S/5a-r3-test.sh $S/5a-r3-m.log $T; echo "bez zmian $(tail -1 $S/5a-r3-m.log)"; grep -E "× |AssertionError" $S/5a-r3-m.log
m kneel-stop.ts "side !== first && share <= 0" "share <= 0"
m melee-clips.ts "standOn(rig, under, w * still" "standOn(rig, 0, w * still"
m fist-clips.ts "standOn(rig, under, w * still" "standOn(rig, 0, w * still"
m melee-clips.ts "const under = stepUnder(rig);" "const under = 0;"
echo KONIEC
