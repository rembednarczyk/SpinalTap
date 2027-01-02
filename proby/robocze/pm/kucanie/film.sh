#!/bin/bash
# film.sh <kolumna> <ujecia...>: kazde ujecie osobnym wejsciem do kolejki
cd /home/user/SpinalTap/.claude/worktrees/kucanie
K=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
c=$1; shift
for u in "$@"; do /home/user/bin/seki-heavy timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/klatki --kucanie --kolumna $c --ujecia $u; done
echo KONIEC
