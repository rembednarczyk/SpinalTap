#!/bin/bash
# film2.sh <kolumna> <ujecia...>: kolumny dzis i runda z kopii, obok pracy w worktree
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; W=$K/kopia; c=$1; shift
rm -rf $W/packages/engine/src; cp -r $K/silnik-$c $W/packages/engine/src; cd $W
for u in "$@"; do /home/user/bin/seki-heavy timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/klatki --upadki --kolumna $c --ujecia $u; done
echo KONIEC $c
