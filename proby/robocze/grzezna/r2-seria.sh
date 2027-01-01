#!/bin/bash
# r2-seria.sh <worktree> <etykieta> <ziarna...>: marsz CO=2, wynik out/r2s-<etykieta>-<ziarno>
S=/tmp/claude-0/s/999399459739/scratchpad; w=$1; l=$2; shift 2; cd $w
for s in "$@"; do o=$S/grzezna/out/r2s-$l-$s; mkdir -p $o; GZ_SEED=$s GZ_CO=${CO:-2} timeout 900 pnpm -s sonda $S/grzezna/r2-mars.ts --timeout 800 --out $o > $o/log 2>&1
python3 -I -c "
import json
d=json.load(open('$o/r2-mars.json')); print('$l ziarno $s', 'n',d['n'],'nie',d['nie'],'grzez',d['grzez'],'niedoszli3',d['niedoszli3'],'zz',d.get('zz'),'nad20',d['nad20'],'top',d['top'][:3],'big',d['big'],d['perStage'])
for o in d['out']: print('   ',json.dumps(o)[:420])" >> $S/grzezna/out/r2-seria.txt 2>&1; done
echo "KONIEC $l" >> $S/grzezna/out/r2-seria.txt
