#!/bin/bash
# duo.sh <prefiks> <zestaw> "nazwy" [<zestaw> "nazwy"...]: kilka naraz, wynik po linii
D=/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom; W=/home/user/SpinalTap/.claude/worktrees/radiowoz; p=$1; shift; n=0
while [ $# -gt 0 ]; do $D/raz.sh $W $p-$n $1 "$2" & n=$((n+1)); shift 2; done; wait
cat $D/$p-[0-9].jsonl | grep '^{' | python3 -I -c "
import sys,json
for l in sys.stdin:
  d=json.loads(l); print(d['name'],'arr',d['arr'],'push',d['push'],'B' if d.get('inBody') else '','rev',d['rev'],[(h[0],h[2],h[4],h[5],h[7]) for h in d['hits']])"
