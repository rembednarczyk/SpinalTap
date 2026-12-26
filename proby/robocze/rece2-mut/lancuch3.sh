#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; D=$S/rece2-mut; O=$S/pm/rece2/kadry; R=/home/user/SpinalTap/.claude/worktrees/rece
export VITEST_MAX_WORKERS=2 FAZA=240
while pgrep -f "mutate.ts .*rece2-mut/a3.json" >/dev/null; do sleep 3; done
foto() { (cd $S/rece2-wt/$1 && /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece2-arkusz.ts $O/$1 $2 > $D/foto3-$1-${2%%,*}.log 2>&1); echo "foto3 $1 $2 rc=$?" >> $D/lancuch3.done; }
foto po stanie-przod,stanie-tyl,chod-przod,chod-tyl,bieg-przod,bieg-tyl; foto po ranny,siad,palenie,sprint,torba,torba2; foto po ogluszenie,skok,skrzynka
foto przed stanie-przod,stanie-tyl; foto dzis stanie-przod,stanie-tyl,skok
echo FOTO >> $D/lancuch3.done
cd $R
for f in b1 b2 b3 b4 b5 b6 c1; do pnpm mutate $D/$f.json --no-baseline --out $D/out-$f > $D/$f.log 2>&1; echo "$f rc=$?" >> $D/lancuch3.done; done
echo KONIEC >> $D/lancuch3.done
