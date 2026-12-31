#!/bin/bash
# trio.sh <prefiks>: najważniejsze miejsca naraz
D=/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom; W=/home/user/SpinalTap/.claude/worktrees/radiowoz
$D/raz.sh $W $1-a put "p143 180 2.2;p143 0 2.2;p670 120 3.2;p670 60 3.2;p177 180 3.2;putkap 315 3.2" & $D/raz.sh $W $1-b kap "kap 224 1.6;kap 208 1.6;kap 180 1.6;kap 232 2.4" & $D/raz.sh $W $1-c calls "calls 9 20 2101;calls 82 20 2101;calls 60 20 2101;calls 30 20 2101" & wait
cat $D/$1-[abc].jsonl | grep '^{' | python3 -I -c "
import sys,json
for l in sys.stdin:
  d=json.loads(l); print(d['name'],'arr',d['arr'],'push',d['push'],'rev',d['rev'],[(h[0],h[2],h[4],h[5],h[7]) for h in d['hits']])"
