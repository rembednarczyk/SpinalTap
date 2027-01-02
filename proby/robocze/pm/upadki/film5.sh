#!/bin/bash
# film5.sh <kolumna> <ujecia...>: nowe z worktree, runda i dzis z kopii
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; c=$1; shift
cd /home/user/SpinalTap/.claude/worktrees/upadki; [ $c = nowe ] || cd $K/kopia
for u in "$@"; do /home/user/bin/seki-heavy timeout 900 node tools/animations/src/porownaj/film/film.ts /root/mixamo $K/klatki5b --upadki --kolumna $c --ujecia $u; done
echo KONIEC $c
