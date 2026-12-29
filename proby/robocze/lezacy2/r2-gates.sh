cd /home/user/SpinalTap/.claude/worktrees/lezacy2
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
while kill -0 5405 2>/dev/null; do sleep 2; done
/home/user/bin/seki-heavy timeout 1500 pnpm gates --only typecheck,lint,depcheck,code-health,hashes:check
echo "KONIEC $?"
