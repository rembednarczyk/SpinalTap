cd /home/user/SpinalTap/.claude/worktrees/mori-atlas
while pgrep -f "/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/koncowe.sh" >/dev/null; do sleep 5; done
GATES_TSC_JOBS=2 VITEST_MAX_WORKERS=2 pnpm gates --out /tmp/claude-0/s/999399459739/scratchpad/0132-e6-gates > /tmp/claude-0/s/999399459739/scratchpad/0132-e6-gates.log 2>&1; echo "rc $?" > /tmp/claude-0/s/999399459739/scratchpad/0132-e6-gates.koniec
