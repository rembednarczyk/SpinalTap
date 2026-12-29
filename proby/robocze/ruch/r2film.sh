#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/ruch; K=/tmp/claude-0/s/999399459739/scratchpad/ruch/r2f
for w in ":1" ":3" "seki_jacket:1" "ballistic_vest:1" "seki_jacket:0" "ballistic_vest:0" "seki_jacket:2" "ballistic_vest:2"; do u=${w%%:*}; n=${w##*:}
[ -d $K/${u:-goly}/0$n-nowe ] || UBIOR=$u /home/user/bin/seki-heavy timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/${u:-goly} --kolumna nowe --ujecia $n; done; echo GOTOWE
