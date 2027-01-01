#!/bin/bash
# $1 worktree, $2 test file (S), $3 out ; env passes
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/$1; cp $S/$2 packages/engine/test/$2; rm -f $3; OUTP=$3 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/engine/test/$2 > $3.log 2>&1; echo KONIEC $? >> $3.log
