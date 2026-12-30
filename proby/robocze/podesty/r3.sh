cd /home/user/SpinalTap/.claude/worktrees/podesty; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
pnpm gates --out /tmp/claude-0/s/999399459739/scratchpad/podesty-gates5 --keep-dist > /tmp/claude-0/s/999399459739/scratchpad/podesty-gates5.log 2>&1
echo KONIEC-BRAMKI >> /tmp/claude-0/s/999399459739/scratchpad/podesty-gates5.log
/home/user/bin/seki-heavy timeout 900 node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/podesty/r3-mut.json --out /tmp/claude-0/s/999399459739/scratchpad/podesty-r3mut > /tmp/claude-0/s/999399459739/scratchpad/podesty-r3mut.log 2>&1
echo KONIEC-MUTACJE >> /tmp/claude-0/s/999399459739/scratchpad/podesty-r3mut.log
