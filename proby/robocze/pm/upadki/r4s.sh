cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run $(ls packages/engine/test/*.ts | grep -E "/(death-from|death-legs|death-hands|lying-skin)") > $K/r4s.log 2>&1; echo KONIEC >> $K/r4s.log
