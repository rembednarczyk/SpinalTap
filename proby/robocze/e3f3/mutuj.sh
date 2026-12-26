#!/bin/bash
# mutuj.sh <plik mutacji> <nazwa>: po 15 mutacji na wejście do kolejki
cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; D=/tmp/claude-0/s/999399459739/scratchpad/e3f3; mkdir -p $D/mut-$2
n=$(python3 -I - "$1" "$D/mut-$2" <<'P'
import json,sys
j=json.load(open(sys.argv[1])); m=j['mutacje']; k=0
for i in range(0,len(m),15): json.dump({**j,'mutacje':m[i:i+15]},open(f'{sys.argv[2]}/{k}.json','w'),ensure_ascii=False); k+=1
print(k)
P
)
for ((i=0;i<n;i++)); do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm mutate $D/mut-$2/$i.json --out $D/mut-$2/out-$i > $D/mut-$2/$i.log 2>&1; echo "$i rc=$?" >> $D/mut-$2/stan; done; echo KONIEC >> $D/mut-$2/stan
