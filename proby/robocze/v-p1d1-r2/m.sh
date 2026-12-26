while [ ! -f /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2/out/koniec ]; do sleep 5; done
cd /home/user/SpinalTap/.claude/worktrees/farba
VITEST_MAX_WORKERS=2 node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2/mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2/mut-out > /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2/mut.log 2>&1
echo kod $? >> /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2/mut.log
