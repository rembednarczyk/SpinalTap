D=/tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2
while [ ! -f $D/out/koniec2 ]; do sleep 4; done
cd /home/user/SpinalTap/.claude/worktrees/farba
VITEST_MAX_WORKERS=2 node tools/dowod/src/mutate.ts $D/mut-3.json --out $D/mut-out3 > $D/mut-3.log 2>&1; echo kod $? >> $D/mut-3.log
