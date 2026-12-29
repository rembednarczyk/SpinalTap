#!/bin/bash
# mutl.sh: probe with each mutation
cd /home/user/SpinalTap/.claude/worktrees/ruch; C=packages/engine/src/renderer/clips; S=/tmp/claude-0/s/999399459739/scratchpad/ruch
run(){ rm -f $S/sonda.txt; timeout 200 pnpm exec vitest run ${T:-packages/engine/test/full-motion-cuts.test.ts} 2>&1 | grep -aE "^(A|B|C) |^[0-9.]+/|FAIL|Error:|Tests " | sort -u -k1,20 | head -3; cat $S/sonda.txt; }
echo "== bez"; run
echo "== still"; sed -i 's/rig.full \&\& still > 1 - 1e-3 ? OWN/rig.full ? OWN/' $C/fist-clips.ts; run; git checkout -q $C/fist-clips.ts
echo "== rolled"; sed -i 's/last !== undefined \&\& last > ROLL_TIME - 0.1/last !== undefined/' $C/full-feet.ts; git diff --stat | tail -1; run; git checkout -q $C/full-feet.ts
echo "== min"; sed -i 's/arms.map((a) => smooth(Math.min(a.k, shows)))/arms.map((a) => smooth(a.k))/' $C/full-lean.ts; sed -i 's/smooth(Math.min(on.k, on.shows))/smooth(on.k)/' $C/full-hands.ts; git diff --stat | tail -1;  run; git checkout -q $C/full-lean.ts $C/full-hands.ts
