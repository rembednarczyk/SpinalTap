#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/luk2; cd /home/user/SpinalTap/.claude/worktrees/luk; H=/home/user/bin/seki-heavy

export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
$H timeout 880 pnpm gates --only typecheck,lint --out $S/gates > $S/gates.log 2>&1; echo $? > $S/gates.kod
$H timeout 880 pnpm exec vitest run packages/sim/test/traffic-golden.test.ts packages/sim/test/determinism.test.ts > $S/zlote.log 2>&1; echo $? > $S/zlote.kod
for i in 0 1; do $H timeout 880 pnpm mutate $S/mut$i.json --no-lock --out $S/mut$i > $S/mut$i.log 2>&1; echo $? > $S/mut$i.kod; done
$H timeout 880 pnpm mutate --auto-linie --base b12bdd168 --testy packages/sim/test/traffic-narrows.test.ts packages/sim/test/traffic-narrows-drive.test.ts --no-lock --out $S/mutl > $S/mutl.log 2>&1; echo $? > $S/mutl.kod
echo koniec > /tmp/claude-0/s/999399459739/scratchpad/luk2/s8.kod
