cd /home/user/SpinalTap/.claude/worktrees/kucanie
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run "$@" > /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/t.log 2>&1
grep -E "AssertionError|Error:|✓|×|Tests |FAIL|Duration" /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/t.log | cut -c1-220 | sort -u | head -50
