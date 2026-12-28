#!/bin/bash
# lokalne mutacje kroju, trzy paczki po kolei
cd /home/user/SpinalTap/.claude/worktrees/mori-cialo
S=/tmp/claude-0/s/999399459739/scratchpad
export SEKI_GLOWA=$S/0132-e4/dom/glowa.vrm VITEST_MAX_WORKERS=2
for k in 1 2 3; do
  /home/user/bin/seki-heavy timeout 850 node tools/dowod/src/mutate.ts docs/mutacje/adr0132-e4-kroje.json --czesc $k/3 --out $S/0132-e4-kroje$k > $S/0132-e4-kroje$k.log 2>&1
  echo "czesc $k kod $?" >> $S/0132-e4-kroje.koniec
done
