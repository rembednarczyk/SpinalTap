S=/tmp/claude-0/s/999399459739/scratchpad/rece3; cd /home/user/SpinalTap/.claude/worktrees/rece
for i in $1; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm mutate $S/p$i.json --no-baseline --out $S/p$i --timeout 900 > $S/p$i.log 2>&1; echo KONIEC $? >> $S/p$i.log; done
