cd /home/user/SpinalTap/.claude/worktrees/cien-c4
VITEST_MAX_WORKERS=2 timeout 250 /home/user/bin/seki-heavy timeout 200 pnpm exec vitest run packages/engine/test/zz-c4.test.ts 2>&1 | grep -vE 'BJS|^$|Skeleton node' | tail -${1:-14} | cut -c1-300
python3 -I - <<'P'
import json
for r in json.load(open('/tmp/claude-0/s/999399459739/scratchpad/c4/sonda-c4.json')):
  print(r['url'],'fringe',r['fringe'],'heads',r['heads'],'maps',r['maps'],'normals differ',r['normals'])
  for x in r['rows']: print('   ',*x)
P
