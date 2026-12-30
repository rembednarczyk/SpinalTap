#!/bin/bash
# G-849/G-2276: po zdjęciach podglądu zamyka go i puszcza bramki
cd /home/user/SpinalTap/.claude/worktrees/podesty
while pgrep -f "podesty/kadry.json --out /tmp/claude-0/s/999399459739/scratchpad/podesty/p-po" >/dev/null; do sleep 5; done
pnpm podglad --stop
VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 pnpm gates --bg --out /tmp/claude-0/s/999399459739/scratchpad/podesty-gates
