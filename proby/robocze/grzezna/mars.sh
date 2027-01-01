#!/bin/bash
# mars.sh <etykieta> <ziarna…>: gz-mars dla ziaren, wynik out/mars-<etykieta>-<ziarno>
A=/tmp/claude-0/s/999399459739/scratchpad/grzezna; l=$1; shift
for s in "$@"; do mkdir -p $A/out/mars-$l-$s; GZ_SEED=$s timeout 1200 pnpm -C ${WT:-/home/user/SpinalTap/.claude/worktrees/grzezna} -s sonda $A/${ZM:-gz-mars.ts} --timeout 600 --out $A/out/mars-$l-$s 2>&1 | tail -1 | cut -c1-200; done
python3 -I - $l "$@" <<'P'
import json,sys
A='/tmp/claude-0/s/999399459739/scratchpad/grzezna/out/mars-'
for s in sys.argv[2:]:
  d=json.load(open(f'{A}{sys.argv[1]}-{s}/gz-mars2.json'))
  print('ziarno',s,'n',d['n'],'nie wysiedli',d['nie'],'max ms',d['most'],'krokow>15ms',d['kroki'],'grzez',sum(1 for o in d['out'] if o['gr']),'niedoszli',sum(1 for o in d['out'] if any(v>1.6 for v in o['d'])))
P
