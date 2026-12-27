cd /home/user/SpinalTap/.claude/worktrees/radiowoz
/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run "$@" 2>&1 | grep -E "×|Assert|Error|Tests|❯ packages|^\s+[-+] " | head -60
