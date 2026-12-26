H=/home/user/bin/seki-heavy
$H timeout 900 node f.mjs full high,medium,low 1 1 > out/f3.log 2>&1
$H timeout 900 node noparam.mjs main > out/n1.log 2>&1
$H timeout 900 node noparam.mjs galaz > out/n2.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/farba && VITEST_MAX_WORKERS=2 node tools/dowod/src/mutate.ts /tmp/claude-0/s/999399459739/scratchpad/v-p1d1/mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-p1d1/mut-out > /tmp/claude-0/s/999399459739/scratchpad/v-p1d1/out/mut.log 2>&1
echo koniec > /tmp/claude-0/s/999399459739/scratchpad/v-p1d1/out/koniec
