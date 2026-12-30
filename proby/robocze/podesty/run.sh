cd /home/user/SpinalTap/.claude/worktrees/podesty; export VITEST_MAX_WORKERS=2
timeout 550 pnpm exec vitest run "$@" 2>&1 | grep -E "×|AssertionError|Error:|Tests|Files|^\s+[-+] " | sort -u | head -40
