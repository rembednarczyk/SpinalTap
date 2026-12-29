cd /home/user/SpinalTap/.claude/worktrees/lezacy2; o=/tmp/claude-0/s/999399459739/scratchpad/lezacy2/t2.log
VITEST_MAX_WORKERS=2 timeout 230 pnpm exec vitest run "$@" > $o 2>&1; grep -E "✓|×|AssertionError|Tests|Error:|Files|expected" $o | cut -c1-220 | head -${N:-40}
