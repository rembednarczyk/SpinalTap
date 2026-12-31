#!/bin/bash
# mm.sh <plik src> <sed> <testy...>: jedna mutacja lokalnie, plik wraca
B=$(mktemp); cd /home/user/SpinalTap/.claude/worktrees/obsada; F=packages/engine/src/renderer/$1; cp $F $B; sed -i "$2" $F; cmp -s $F $B && echo "NIC NIE ZMIENIA $2"; echo "=== $2"; $(dirname $0)/m.sh $(dirname $0)/pins-m.txt "${@:3}"; cp $B $F
