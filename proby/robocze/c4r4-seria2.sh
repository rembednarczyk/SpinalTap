cd /home/user/SpinalTap/.claude/worktrees/cien-c4
until grep -q KONIEC /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-seria.log; do sleep 3; done
H=/home/user/bin/seki-heavy
$H timeout 900 bash tools/e2e.sh --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-snap e2e/npr-perf.spec.ts -g "superstructures of 2077 over" --update-snapshots --trace off > /dev/null 2>&1; echo "snap $?"
$H timeout 1400 bash tools/e2e.sh --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-npr4 e2e/npr-perf.spec.ts --trace off > /dev/null 2>&1; echo "npr4 $?"
echo KONIEC2
