#!/bin/bash
K=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie; W=/home/user/SpinalTap/.claude/worktrees/kucanie
cd $W; /home/user/bin/seki-heavy timeout 800 pnpm --filter @seki/app build > $K/build.log 2>&1 && rm -rf $K/dist-po && cp -r packages/app/dist $K/dist-po && git rev-parse HEAD > $K/dist-po/SHA.txt; echo "BUILD $?"
$K/film.sh nowe 0 1 2 3 4 5 6 7 8 9 10
$K/dzis.sh $K/film.sh dzis 0 1 2 3 4 5 6 7 8 9 10
echo GOTOWE
