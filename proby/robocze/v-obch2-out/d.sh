S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-obch2-out; export VITEST_MAX_WORKERS=2
while [ ! -f $O/n.koniec ]; do sleep 2; done
export V_SC=$(python3 -I -c "
import json
r=json.load(open('$O/d-h/v-obch2-d.json')); r=r.get('result',r)
print(json.dumps([[json.loads(x)['i'],json.loads(x)['s']] for x in r['out']]))")
cd $S/w-obch2-b; /home/user/bin/seki-heavy timeout 620 pnpm -s sonda $O/v-obch2-d.ts --no-lock --timeout 600 --out $O/d-b > $O/d-b.log 2>&1; echo KONIEC > $O/d.koniec
