#!/bin/bash
# nagraj.sh <pliki> <ujecia...>: jedno ujęcie jednego pliku na wejście do kolejki
cd ${WT:-/home/user/SpinalTap/.claude/worktrees/gen-fartuch}; D=/tmp/claude-0/s/999399459739/scratchpad/e3f3; f=$1; shift
for n in "$@"; do /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $D/film.mp4 --klatki $D/film --ujecia $n --pliki $f $D/mori/stala.vrm=dziś $D/mori/lancuszki-rzad.vrm=przedtem $D/mori/n10.vrm=teraz >> $D/nagraj9-$f.log 2>&1; done; echo KONIEC >> $D/nagraj9-$f.log
