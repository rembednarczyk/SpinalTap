#!/bin/bash
# vt.sh <pliki...>: testy z korzenia, krótki wynik
cd /home/user/SpinalTap/.claude/worktrees/dobycie; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run "$@" 2>&1 | grep -E "FAIL|Error:|✗|×|Tests|Test Files|expected|❯ packages.*test.ts:" | head -50 | cut -c1-210
