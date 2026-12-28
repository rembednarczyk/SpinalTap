S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-p3a3a-r2; rm -f $S/v-p3a3a-r2-odcisk.txt
MUT=baza pnpm exec vitest run packages/engine/test/v-odcisk.test.ts 2>&1 | grep -E "Error|passed|failed"
for i in 5 6 9 11 12; do
python3 - $i <<'P'
import json,sys
m=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/v-p3a3a-r2-mut.json'))['mutacje'][int(sys.argv[1])]
s=open(m['plik']).read(); open(m['plik'],'w').write(s.replace(m['tekst'],m['zamiana']))
P
MUT="mutacja $((i+1))" pnpm exec vitest run packages/engine/test/v-odcisk.test.ts 2>&1 | grep -E "Error|failed"
git checkout -- packages/engine/src
done
