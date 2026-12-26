#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; D=$S/rece2-mut; O=$S/pm/rece2/kadry; R=/home/user/SpinalTap/.claude/worktrees/rece
export VITEST_MAX_WORKERS=2 FAZA=240
while ! grep -q "d1 rc" $D/lancuch4.done; do sleep 3; done
kill $(pgrep -f "bash .*rece2-mut/lancuch4.sh" | head -1)
P=$(pgrep -f "^/opt/node22/bin/node .*dowod/src/mutate.ts .*rece2-mut/d2.json"); [ -n "$P" ] && kill -INT $P
sleep 8
foto() { (cd $S/rece2-wt/$1 && /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/rece2-arkusz.ts $O/$1 $2 > $D/foto5-$1-${2%%,*}.log 2>&1); echo "foto5 $1 $2 rc=$?" >> $D/lancuch5.done; }
A=stanie-przod,stanie-tyl,chod-przod,chod-tyl,bieg-przod,bieg-tyl
for v in przed dzis po; do foto $v $A; done
for v in dzis po; do foto $v ranny,siad,palenie,sprint,torba; foto $v ogluszenie,skok,skrzynka,torba2; done
echo FOTO >> $D/lancuch5.done
cd $R
for f in d2 d3 d4 d5 d6; do pnpm mutate $D/$f.json --no-baseline --out $D/out-$f > $D/$f.log 2>&1; echo "$f rc=$?" >> $D/lancuch5.done; done
echo KONIEC >> $D/lancuch5.done
