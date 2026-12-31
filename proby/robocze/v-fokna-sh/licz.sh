run(){ VDEF=$PWD/../v-fokna-sh/po/fel-lite.facade.json VOUT=$PWD/../v-fokna-sh/ops-$1.json timeout 250 pnpm exec vitest run packages/engine/test/v-fokna-count.test.ts 2>&1 | grep -E "Error:|passed|failed" ; }
rm -f ../v-fokna-sh/ops-*.json; run po
[ -f ../v-fokna-sh/ops-po.json ] || exit 1
git checkout -q origin/main -- packages/engine/src; run przed; git checkout -q HEAD -- packages/engine/src; git status --short
python3 -I -c "
import json
a,b=[json.load(open('../v-fokna-sh/ops-%s.json'%v)) for v in ('przed','po')]
for k in a:
  print(k,a[k]['px'],'ops',a[k]['ops'],'->',b[k]['ops'],'tex',a[k]['tex'],b[k]['tex'])
  A,B=a[k]['by'],b[k]['by']
  d=sorted(((round(B.get(f,0)-A.get(f,0),1),f,A.get(f,0),B.get(f,0)) for f in set(A)|set(B)),key=lambda x:-abs(x[0]))[:9]
  print('   ',d)
"
