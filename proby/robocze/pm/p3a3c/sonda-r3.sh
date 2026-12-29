#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/zdobienia; VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run packages/engine/test/zz-sonda.test.ts --disable-console-intercept 2>&1 | grep -E "^w6|^r1|RAZEM|^ |^0\.|^\[|Error|✗|FAIL" | cut -c1-800 | head -${1:-40}
