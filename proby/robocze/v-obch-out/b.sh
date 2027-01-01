S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-obch-out
cd $S/v-obch; /home/user/bin/seki-heavy timeout 800 pnpm -s sonda $O/v-obch-b.ts --no-lock --timeout 780 --out $O/drzwi-head > $O/drzwi-head.log 2>&1
export V_SC=$(python3 -I -c "
import json
r=json.load(open('$O/drzwi-head/v-obch-b.json')); r=r.get('result',r)
print(json.dumps([[json.loads(x)['i'],json.loads(x)['s']] for x in r['out']]))")
cd $S/v-obch-b; /home/user/bin/seki-heavy timeout 800 pnpm -s sonda $O/v-obch-b.ts --no-lock --timeout 780 --out $O/drzwi-baza > $O/drzwi-baza.log 2>&1
echo KONIEC > $O/b.koniec
