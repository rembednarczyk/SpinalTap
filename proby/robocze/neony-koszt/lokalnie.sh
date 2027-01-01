#!/bin/bash
# lokalnie.sh <tag> <argumenty licz.mjs...>
S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/neony-koszt
t=$1; shift; mkdir -p $S/neony-koszt/$t
cd $W/tools/zdjecia && DIST_PO=$S/neony-koszt/dist-po DIST_PRZED=$DIST_PRZED OUT=$S/neony-koszt/$t ZDJECIA_LIB=$W/tools/zdjecia/src/game.ts timeout 800 node $S/neony-koszt/licz.mjs "$@" > $S/neony-koszt/$t.log 2>&1
echo "kod $?" >> $S/neony-koszt/$t.log
