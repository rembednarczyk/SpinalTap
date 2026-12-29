#!/bin/bash
# runda.sh: test, build do dist-po3, dwa kadry portalu
cd /home/user/SpinalTap/.claude/worktrees/zdobienia; K=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3c; export VITEST_MAX_WORKERS=2
SONDA=$K/sonda5.txt DOM=w67499277 /home/user/bin/seki-heavy timeout 400 bash -c 'pnpm exec tsc --noEmit -p packages/engine 2>&1 | head -20; pnpm exec vitest run packages/engine/test/zz-sonda.test.ts packages/engine/test/facade2077*.test.ts packages/engine/test/wall-*.test.ts packages/engine/test/worn*.test.ts packages/engine/test/super*.test.ts packages/engine/test/koi*.test.ts packages/engine/test/town-walls*.test.ts' > $K/runda-test.log 2>&1
$K/bud.sh dist-po3; tail -1 $K/bud-dist-po3.log
cd $K; H="/home/user/bin/seki-heavy timeout 900"; P="crowd=off&traffic=off&look=full,elewacje"
$H node zdj.mjs dist-po3 proba "weather=rain&$P" 22 ${1:-portal3,zdobienia} kadry.json > proba.log 2>&1
echo KONIEC; tail -3 $K/sonda5.txt; grep -E "FAIL|Tests |error TS" $K/runda-test.log
