#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/radiowoz
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/police- packages/sim/test/tessen-hunt packages/sim/test/traffic-golden packages/sim/test/determinism > /tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/testy3.log 2>&1; echo rc $? >> /tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/testy3.log
