#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/radiowoz
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 bash -c 'pnpm exec tsc --noEmit -p packages/sim; echo "tsc rc $?"; pnpm exec eslint packages/sim/test/police-keep-line.test.ts; echo "eslint rc $?"; pnpm exec vitest run packages/sim/test/police-keep-line.test.ts; echo "vitest rc $?"' > $S/radiowoz/dom/tl2.log 2>&1; echo "rc $?" >> $S/radiowoz/dom/tl2.log
