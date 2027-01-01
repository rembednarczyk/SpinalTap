#!/bin/bash
# r2-slad.sh <worktree> <ziarno> <nazwa>
S=/tmp/claude-0/s/999399459739/scratchpad; o=$S/grzezna/out/slad-$$; mkdir -p $o; cd $1
GZ_SEED=$2 GZ_CO=${CO:-2} GZ_ONLY="$3" timeout 700 pnpm -s sonda $S/grzezna/r2-slad.ts --no-lock --timeout 100 --out $o | cut -c1-100
python3 -I -c "
import json
d=json.load(open('$o/r2-slad.json'))
for t in d['TR']: print(*[json.dumps(x).replace('\"','') for x in t])
print(d['ends'])"
