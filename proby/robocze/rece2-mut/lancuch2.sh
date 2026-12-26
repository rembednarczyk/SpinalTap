#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; D=$S/rece2-mut; O=$S/pm/rece2/kadry; R=/home/user/SpinalTap/.claude/worktrees/rece
export VITEST_MAX_WORKERS=2
while pgrep -f "mutate.ts .*rece2-mut/a4.json" >/dev/null; do sleep 3; done
foto() { (cd $S/rece2-wt/$1 && FAZA=$4 /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece2-arkusz.ts $O/$3 $2 > $D/foto2-$3-${2%%,*}.log 2>&1); echo "foto2 $3 $2 rc=$?" >> $D/lancuch2.done; }
foto po stanie-przod faza20 20; foto po stanie-przod faza160 160; foto po stanie-przod faza240 240
echo FAZY >> $D/lancuch2.done
cd $R
for f in a3 b1 b2 b3 b4 b5 b6 c1; do pnpm mutate $D/$f.json --no-baseline --out $D/out-$f > $D/$f.log 2>&1; echo "$f rc=$?" >> $D/lancuch2.done; done
echo KONIEC >> $D/lancuch2.done
