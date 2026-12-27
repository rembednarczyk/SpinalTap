cd /home/user/SpinalTap/.claude/worktrees/pliki
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run "$@" --maxWorkers=1 --reporter=verbose 2>&1 | grep -E "✓|×|→|Error|Tests |Files |Duration|❯ pack"
