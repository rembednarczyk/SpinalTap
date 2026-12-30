cd /home/user/SpinalTap/.claude/worktrees/dostawcze; export VITEST_MAX_WORKERS=2
for k in 1 2 3 4; do timeout 1500 pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/dostawcze-mutA.json --auto-progi --auto-linie --max 40 --base origin/main --testy packages/sim/test/van-line.test.ts --czesc $k/4 --out /tmp/claude-0/s/999399459739/scratchpad/dostawcze-mutA$k > /tmp/claude-0/s/999399459739/scratchpad/dostawcze-mutA$k.log 2>&1; echo czesc $k $?; done
echo KONIEC
