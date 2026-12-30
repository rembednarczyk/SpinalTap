#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/obsada; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada
/home/user/bin/seki-heavy bash -c "for k in nowe dzis; do timeout 400 node tools/animations/src/porownaj/film/film.ts /root/mixamo $O/klatki --obsada --obrys --kolumna \$k; done"; echo GOTOWE
