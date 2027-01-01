#!/bin/bash
# $1 out  $2 test name filter
cd /home/user/SpinalTap/.claude/worktrees/przewrot
export OUTP=/tmp/claude-0/s/999399459739/scratchpad/$1; rm -f $OUTP
VITEST_MAX_WORKERS=2 timeout 230 pnpm exec vitest run packages/engine/test/przewrot-probe.test.ts -t "$2" 2>&1 | grep -E 'FAIL|Error|Tests|❯ pack' | head -12 | cut -c1-200; cat $OUTP
