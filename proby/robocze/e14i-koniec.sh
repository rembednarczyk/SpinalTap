#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/kabury
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
/home/user/bin/seki-heavy timeout 900 pnpm gates --only typecheck,lint --out /tmp/claude-0/s/999399459739/scratchpad/e14i-gates > /tmp/claude-0/s/999399459739/scratchpad/e14i-gates.log 2>&1; echo "kod $?" >> /tmp/claude-0/s/999399459739/scratchpad/e14i-gates.log
/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/{carry-fit,carry-gear,loadout,carry-activity,garment-assets,garment-opening,garment-weights,menu-and-garment-retry,vest-plate-model,car-seat-model}.test.ts > /tmp/claude-0/s/999399459739/scratchpad/e14i-testy.log 2>&1; echo "kod $?" >> /tmp/claude-0/s/999399459739/scratchpad/e14i-testy.log
