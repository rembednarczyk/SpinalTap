#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-schody3-po; F=packages/sim/src/content/lublin/step-bands.ts
sed 's#/home/user/SpinalTap/.claude/worktrees/schody3/#/tmp/claude-0/s/999399459739/scratchpad/v-schody3-po/#g' $S/schody3/baza.ts > $S/v-schody3/v-baza.ts
w() { sed -i "$2" $F; VITEST_MAX_WORKERS=2 pnpm sonda $S/v-schody3/v-baza.ts --timeout 200 --out $S/v-schody3/war-$1 > $S/v-schody3/war-$1.log 2>&1; echo "war $1 $?" >> $S/v-schody3/war.stan; git checkout -q -- $F; }
w baza 's/^x$/x/'
w fill 's/export const FILL = 0.05;/export const FILL = 0.3;/'
w fall 's/^const FALL = 0.5;/const FALL = 0.65;/'
w flat 's/^const FLAT = 0.2;/const FLAT = 0.35;/'
