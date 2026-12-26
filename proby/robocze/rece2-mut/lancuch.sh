#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; D=$S/rece2-mut; O=$S/pm/rece2/kadry; mkdir -p $O; R=/home/user/SpinalTap/.claude/worktrees/rece
export VITEST_MAX_WORKERS=2
while pgrep -f "mutate.ts .*rece2-mut/a1.json" >/dev/null; do sleep 3; done
foto() { (cd $S/rece2-wt/$1 && /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece2-arkusz.ts $O/$1 $2 > $D/foto-$1-${2%%,*}.log 2>&1); echo "foto $1 ${2%%,*} rc=$?" >> $D/lancuch.done; }
A=stanie-przod,stanie-tyl,chod-przod,chod-tyl,bieg-przod,bieg-tyl
B=torba,torba2,skrzynka,ogluszenie,skok; C=ranny,siad,palenie,sprint
foto po $A; foto przed $A; foto dzis $A; foto po $B; foto po $C; foto dzis $B; foto dzis $C
cd $R
for f in a2 a3 a4 b1 b2 b3 b4 b5 b6 b7; do pnpm mutate $D/$f.json --no-baseline --out $D/out-$f > $D/$f.log 2>&1; echo "$f rc=$?" >> $D/lancuch.done; done
echo KONIEC >> $D/lancuch.done
