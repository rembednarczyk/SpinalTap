#!/bin/bash
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; cd /home/user/SpinalTap/.claude/worktrees/bruk; H="/home/user/bin/seki-heavy timeout 900"
$H node tools/zdjecia/src/cli.ts $B/r3s.json --dist po=$B/dist-po --out $B/r3zs
$H node tools/zdjecia/src/cli.ts $B/r3p.json --dist po=$B/dist-po --dist przed=$B/dist-73d --out $B/r3zp
for o in "0 6" "6 12"; do $H node $B/film3.mjs $B/dist-po $B/r3m/po $o; $H node $B/film3.mjs $B/dist-73d $B/r3m/przed $o; done
echo KONIEC
