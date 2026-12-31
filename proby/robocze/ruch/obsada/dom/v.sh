#!/bin/bash
# v.sh <log> <pliki...>: testy pliku bez zamka (docs/agenci-kroki/bramki.md:29)
L=$1; shift; cd /home/user/SpinalTap/.claude/worktrees/obsada; export VITEST_MAX_WORKERS=2
timeout 900 pnpm exec vitest run "$@" > $L 2>&1; echo "KOD $?" >> $L
