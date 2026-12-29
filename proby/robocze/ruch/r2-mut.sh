#!/bin/bash
# r2-mut.sh <out> [więcej]
cd /home/user/SpinalTap/.claude/worktrees/ruch; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/$1; shift
E=packages/engine/test; TT="$E/full-motion-cuts.test.ts $E/full-motion-edges.test.ts $E/full-motion.test.ts $E/upper-fit.test.ts $E/fist-clips.test.ts $E/arm-load.test.ts $E/arm-clip.test.ts $E/arm-jog.test.ts $E/vest-plate-model.test.ts $E/lying-jump.test.ts tools/animations/test/ustawienie.test.ts tools/animations/test/wysokosci.test.ts"
node tools/dowod/src/mutate.ts --auto-linie --auto-progi --base 9550e0545 --testy $TT --max 102 --ci --out $O "$@" > $O.log 2>&1; echo "koniec $?" >> $O.log
