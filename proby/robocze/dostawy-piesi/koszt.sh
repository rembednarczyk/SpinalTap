export V_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi/koszt.txt VITEST_MAX_WORKERS=1
for k in 1 2 3 4; do
 for w in przed po; do
  [ $w = przed ] && cd /tmp/claude-0/s/999399459739/scratchpad/dostawy-baza  || cd /home/user/SpinalTap/.claude/worktrees/dostawy
  V_NAME=$w timeout 300 pnpm exec vitest run packages/sim/test/zz-koszt.test.ts > /tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi/koszt-$w.log 2>&1
 done
done
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi/koszt.txt
