#!/bin/bash
# run.sh <lista> <dist> <out>
L=/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; cd /home/user/SpinalTap/.claude/worktrees/lampiony
/home/user/bin/seki-heavy timeout 900 pnpm -s zdjecia $1 --dist po=$2 --out $3 > $3.log 2>&1; echo "koniec $?" >> $3.log
