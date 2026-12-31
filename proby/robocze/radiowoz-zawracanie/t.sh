cd /home/user/SpinalTap/.claude/worktrees/radiowoz
timeout 118 pnpm exec vitest run "$@" 2>&1 | grep -E "^round|^ZZ|✗|×|FAIL|Tests|AssertionError|expected|received|^ *[-+] " | cut -c1-240
