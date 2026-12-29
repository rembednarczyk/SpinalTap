#!/bin/bash
# film2.sh <ujęcia...>: klatki „nowe” i „oryginal” od nowa do klatki2
cd /home/user/SpinalTap/.claude/worktrees/ruch
K=/tmp/claude-0/s/999399459739/scratchpad/ruch/klatki2; F="node tools/animations/src/porownaj/film/film.ts /root/mixamo $K"
for n in "$@"; do rm -rf $K/$(printf %02d $n)-nowe; /home/user/bin/seki-heavy timeout 900 $F --kolumna nowe --ujecia $n || exit 1; done
/home/user/bin/seki-heavy timeout 900 $F --kolumna oryginal --ujecia $(echo "$@" | tr ' ' ',') && echo GOTOWE
