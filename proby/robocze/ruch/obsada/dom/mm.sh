#!/bin/bash
# mm.sh <plik src> <sed> <testy...>: jedna mutacja lokalnie, plik wraca
cd /home/user/SpinalTap/.claude/worktrees/obsada; F=packages/engine/src/renderer/$1; cp $F /tmp/mm.bak; sed -i "$2" $F; cmp -s $F /tmp/mm.bak && echo "NIC NIE ZMIENIA $2"; echo "=== $2"; $(dirname $0)/m.sh $(dirname $0)/pins-m.txt "${@:3}"; cp /tmp/mm.bak $F
