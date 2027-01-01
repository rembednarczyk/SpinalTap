#!/bin/bash
B=/tmp/claude-0/s/999399459739/scratchpad/pm/fbruk; cd /home/user/SpinalTap/.claude/worktrees/bruk
while ! grep -q KONIEC $B/r5w.log; do sleep 3; done
for i in 1 2 3; do /home/user/bin/seki-heavy timeout 900 node tools/zdjecia/src/cli.ts $B/r5d.json --dist po=$B/dist-po --out $B/r5zd; [ -s $B/r5zd/po/w-bok.png ] && break; sleep 20; done
echo KONIEC
