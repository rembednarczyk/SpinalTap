#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/luk2; cd /home/user/SpinalTap/.claude/worktrees/luk
until [ -f $S/s2.kod ]; do sleep 3; done
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
/home/user/bin/seki-heavy timeout 880 pnpm mutate $S/mut.json --no-lock --out $S/mut > $S/mut.log 2>&1; echo $? > $S/mut.kod
/home/user/bin/seki-heavy timeout 880 pnpm gates --only typecheck,lint --out $S/gates > $S/gates.log 2>&1; echo $? > $S/gates.kod
/home/user/bin/seki-heavy timeout 880 pnpm mutate $S/pusty.json --auto-linie --base b12bdd168 --no-lock --out $S/mutl > $S/mutl.log 2>&1; echo $? > $S/mutl.kod
