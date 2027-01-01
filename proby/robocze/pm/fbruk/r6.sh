#!/bin/bash
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; cd /home/user/SpinalTap/.claude/worktrees/bruk; H="/home/user/bin/seki-heavy timeout 900"
$H timeout 400 pnpm --filter @seki/app build > $B/r6-build.log 2>&1 || { echo BUILD PADL; echo KONIEC; exit 1; }
rm -rf $B/dist-po; cp -r packages/app/dist $B/dist-po; git rev-parse HEAD > $B/dist-po.sha; echo zbudowane
for l in r6s1 r6s2 r5l; do for i in 1 2 3; do $H node tools/zdjecia/src/cli.ts $B/$l.json --dist po=$B/dist-po --out $B/r6-$l | tail -12; grep -q BRAK $B/r6-$l/zdjecia.txt || break; sleep 15; done; done
echo KONIEC
