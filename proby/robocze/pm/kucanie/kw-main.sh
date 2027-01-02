#!/bin/bash
# linia bazowa main: strażnik i udział 0,8; sprząta po main-src
cd /home/user/SpinalTap/.claude/worktrees/kucanie
P=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
run() { timeout 400 pnpm exec vitest run packages/engine/test/zz-kucwst.test.ts 2>&1 | grep -E "Error|Duration|Tests"; }
export -f run
$P/main-src.sh bash -c "V_WHO=guard V_OUT=$P/kw-main-guard.json run; V_K=0.8 V_N=12 V_OUT=$P/kw-main-seki8.json run"
git rm -q -f packages/engine/src/npr/{figure-line,neon-hung,neon-tops,wet-beyond}.ts
echo KONIEC
