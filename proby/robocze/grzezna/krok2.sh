#!/bin/bash
# krok2.sh <etykieta> <GZ_ONLY>: gz-mars2b tylko dla podanych miejsc, ziarno 1, w drzewie roboczym
A=/tmp/claude-0/s/999399459739/scratchpad/grzezna; mkdir -p $A/out/k-$1; export GZ_CO=1 GZ_SEED=1 GZ_ONLY="$2"
timeout 230 pnpm -C ${WT:-/home/user/SpinalTap/.claude/worktrees/grzezna} -s sonda $A/gz-mars2b.ts --timeout 220 --out $A/out/k-$1 2>&1 | tail -3 | cut -c1-300
python3 -I -c "
import json;d=json.load(open('$A/out/k-$1/gz-mars2b.json'));print('max',d['most'],'kroki',d['kroki']);[print(t) for t in d['top']];[print(json.dumps(o)[:300]) for o in d['out']]"
