#!/bin/bash
# poscig-czas2.sh: czas procesora na krok na wezwaniu, 5 rund na zmianę; potem dowod
S=/tmp/claude-0/s/999399459739/scratchpad; W=$S/poscig-wt; cd $W; O=$S/poscig/czas2.txt; rm -f $O
T=packages/sim/test/zz-poscig-czas.test.ts; sed -i 's/of \["poscig", "wezwanie"\]/of ["wezwanie"]/; s/rep < 4/rep < 5/' $T
for r in 1 2 3 4 5; do for t in baza po; do
if [ $t = baza ]; then git checkout -q cabd4013f -- packages/sim/src && git clean -fdq packages/sim/src; else $S/poscig-sync.sh; git -C /home/user/SpinalTap/.claude/worktrees/poscig show cabd4013f:packages/sim/src/presentation/render-sync.ts > packages/sim/src/presentation/render-sync.ts; rm -f packages/sim/src/presentation/arrivals.ts; fi
V_TAG=$t V_OUT=$O VITEST_MAX_WORKERS=1 timeout 200 pnpm exec vitest run $T > $S/poscig/czas2.log 2>&1; done; done; echo koniec >> $O
