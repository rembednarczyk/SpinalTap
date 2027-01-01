#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje
while kill -0 $1 2>/dev/null; do sleep 3; done
M=/tmp/claude-0/s/999399459739/scratchpad/dostawy-main
D=/home/user/SpinalTap/.claude/worktrees/dostawy
(cd $D; VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/sim/test/determinism.test.ts packages/sim/test/traffic-golden.test.ts packages/sim/test/police-unit-golden.test.ts > /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/zlote.log 2>&1)
(cd /tmp/claude-0/s/999399459739/scratchpad/dostawy-przel; pnpm map:przelicz --od osm:props --out /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/przelicz > /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/przelicz.log 2>&1; git status --short > /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/przelicz-status.txt)
./bieg.sh po-a jazda 1,2,3,4
./bieg.sh po-b jazda 5,6,7,8,9,10,11,12
./bieg.sh po-s1 stoi 1,2 . "" 100
./bieg.sh po-s2 stoi 3,4 . "" 100
P_HOUR=10 ./bieg.sh po-g10 jazda 1,2,3 "Grodzka|Rynek|Krakowskie"
for t in przed:$M po:$D; do (cd ${t#*:}; P_OUT=$PWD/../x P_OUT=/tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/klin-${t%%:*}.jsonl VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/sim/test/zz-klin.test.ts > /tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/klin-${t%%:*}.log 2>&1); done
