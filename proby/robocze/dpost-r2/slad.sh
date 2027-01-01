#!/bin/bash
# slad.sh <worktree> <etykieta> <places json> <seed> <mode> <id>
S=/tmp/claude-0/s/999399459739/scratchpad; cd $1; export VITEST_MAX_WORKERS=1
sed 's#"PART"#"0/1"#' $S/dpost-r2/zz-krag.test.ts > packages/sim/test/zz-slad.test.ts
rm -f $S/dpost-r2/$2.txt; P_TR=$S/dpost-r2/$2.txt P_ID=$6 P_PL=$3 P_SEEDS=$4 P_MODES=$5 P_OUT=/dev/null /home/user/bin/seki-heavy timeout 200 pnpm exec vitest run packages/sim/test/zz-slad > /dev/null 2>&1
rm -f packages/sim/test/zz-slad.test.ts
