cd /home/user/SpinalTap/.claude/worktrees/cien-c4
until grep -q KONIEC2 /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-seria2.log; do sleep 3; done
/home/user/bin/seki-heavy timeout 1400 bash tools/e2e.sh --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/c4r4-w3 e2e/w3-cover.spec.ts --trace off > /dev/null 2>&1; echo "w3 $?"
echo KONIEC3
