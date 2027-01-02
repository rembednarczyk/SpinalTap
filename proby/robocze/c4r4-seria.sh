cd /home/user/SpinalTap/.claude/worktrees/cien-c4
H=/home/user/bin/seki-heavy
$H timeout 850 pnpm build > /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-build.log 2>&1; echo "build $?"
$H timeout 600 node /tmp/claude-0/s/999399459739/scratchpad/c4/c4r3-settle.mjs packages/app/dist "" 2 > /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-settle2.log 2>&1; echo "settle $?"
$H timeout 1400 bash tools/e2e.sh --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-rynek e2e/models.spec.ts -g rynek --trace off > /dev/null 2>&1; echo "rynek $?"
$H timeout 1400 bash tools/e2e.sh --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-npr2 e2e/npr-perf.spec.ts --trace off > /dev/null 2>&1; echo "npr2 $?"
$H timeout 1400 bash tools/e2e.sh --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-npr3 e2e/npr-perf.spec.ts --trace off > /dev/null 2>&1; echo "npr3 $?"
echo KONIEC
