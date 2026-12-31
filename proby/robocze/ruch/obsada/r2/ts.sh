#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/obsada
for o in 1 0; do OLD=$o timeout 200 pnpm exec vitest run --silent=false --disable-console-intercept packages/engine/test/zz-sonda-plecak.test.ts > /tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/r2/pl$o.log 2>&1; done
WHO=woman timeout 200 pnpm exec vitest run --silent=false --disable-console-intercept packages/engine/test/zz-sonda-plecak.test.ts > /tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/r2/plw.log 2>&1
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/r2/plw.log
