#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; D=$S/rece2-mut; O=$S/pm/rece2/kadry; R=/home/user/SpinalTap/.claude/worktrees/rece
export VITEST_MAX_WORKERS=2 FAZA=240
foto() { (cd $S/rece2-wt/$1 && /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece2-arkusz.ts $O/$1 $2 > $D/foto4-$1.log 2>&1); echo "foto4 $1 rc=$?" >> $D/lancuch4.done; }
foto przed stanie-przod,stanie-tyl; foto dzis stanie-przod,stanie-tyl,ogluszenie,skok; foto po stanie-przod,stanie-tyl
echo FOTO >> $D/lancuch4.done
cd $R
for f in d1 d2 d3 d4 d5; do [ -f $D/$f.json ] || continue; pnpm mutate $D/$f.json --no-baseline --out $D/out-$f > $D/$f.log 2>&1; echo "$f rc=$?" >> $D/lancuch4.done; done
echo KONIEC >> $D/lancuch4.done
