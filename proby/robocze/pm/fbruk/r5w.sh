#!/bin/bash
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; cd /home/user/SpinalTap/.claude/worktrees/bruk; H="/home/user/bin/seki-heavy timeout 900"
$H timeout 400 pnpm --filter @seki/app build > $B/r5-build.log 2>&1 || { echo BUILD PADL; echo KONIEC; exit 1; }
rm -rf $B/dist-po; cp -r packages/app/dist $B/dist-po; git rev-parse HEAD > $B/dist-po.sha; echo zbudowane
$H node tools/zdjecia/src/cli.ts $B/r5s.json --dist po=$B/dist-po --out $B/r5zs
$H node tools/zdjecia/src/cli.ts $B/r5l.json --dist po=$B/dist-po --out $B/r5zl
for o in "0 6" "6 12"; do $H node $B/film3.mjs $B/dist-po $B/r5m/po $o; done
echo KONIEC
