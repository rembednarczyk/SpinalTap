S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/kop-sprint; export VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off
for s in I J K G H; do for i in 0 1; do OUTP=$S/kop/v11-$s$i.txt SET=$s SH=$i/2 timeout 400 node_modules/.bin/vitest run packages/engine/test/v-kop4-a.test.ts >/dev/null 2>&1 & done; wait; echo $s; done; echo KONIEC v11
