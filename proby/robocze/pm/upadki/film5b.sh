#!/bin/bash
# kadry rundy 5 poprawionym filmem: nowe (worktree), runda (kopia = 369cf9413), dzis (kopia z silnikiem origin/main)
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
$K/film5.sh nowe 11 3 6 8 5 12 > $K/f5n.log 2>&1
$K/film5.sh runda 11 3 6 8 5 12 > $K/f5r.log 2>&1
git -C $K/kopia checkout -q origin/main -- packages/engine/src
$K/film5.sh dzis 11 3 6 8 5 12 > $K/f5d.log 2>&1
