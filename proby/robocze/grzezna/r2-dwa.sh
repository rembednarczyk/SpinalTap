#!/bin/bash
# r2-dwa.sh <worktree> <etykieta> <ziarno> <nazwy>: marsz w wybranych miejscach
S=/tmp/claude-0/s/999399459739/scratchpad; mkdir -p $S/grzezna/out/$2; cd $1
GZ_SEED=$3 GZ_CO=${CO:-2} GZ_ONLY="$4" timeout 700 pnpm -s sonda ${ZM:-$S/v-grzezna-mars.ts} --timeout 600 --out $S/grzezna/out/$2 | cut -c1-200
python3 -I -c "
import json,sys,glob
d=json.load(open(glob.glob('$S/grzezna/out/$2/*mars*.json')[0] if 0 else [f for f in glob.glob('$S/grzezna/out/$2/*.json') if 'meta' not in f][0]))
for k,v in d.items():
  if isinstance(v,list): [print(k,json.dumps(o)[:600]) for o in v[:12]]
  else: print(k,json.dumps(v)[:300])"
