#!/bin/bash
# r2-testy.sh <log> <pliki...>: po 4 pliki, każde wejście osobno w kolejce
S=/tmp/claude-0/s/999399459739/scratchpad; L=$S/grzezna/out/$1; shift; cd /home/user/SpinalTap/.claude/worktrees/grzezna; export VITEST_MAX_WORKERS=2; : > $L
while [ $# -gt 0 ]; do p=("${@:1:5}"); shift $(( $# < 5 ? $# : 5 )); /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run "${p[@]}" > $L.raw 2>&1; echo "rc $? ${p[*]##*/}" >> $L; grep -aE "×|FAIL|Tests |AssertionError|mismatched|expected \"|received \"|Duration|^ *[-+] +\"[0-9a-f]{16}" $L.raw | cut -c1-260 | sort -u >> $L; done; echo KONIEC >> $L
