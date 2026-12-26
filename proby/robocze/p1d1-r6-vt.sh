#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/farba
/home/user/bin/seki-heavy timeout 800 env VITEST_MAX_WORKERS=2 pnpm exec vitest run "$@" > /tmp/claude-0/s/999399459739/scratchpad/p1d1-r6-vt.log 2>&1
grep -E "✗|×|FAIL|Error:|Tests |Test Files|Expected|Received|^\s+[-+] |❯ (packages|test).*:[0-9]+:[0-9]+" /tmp/claude-0/s/999399459739/scratchpad/p1d1-r6-vt.log | head -${LINES_MAX:-60}
