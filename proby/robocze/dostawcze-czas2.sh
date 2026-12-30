export VITEST_MAX_WORKERS=1
for d in /tmp/claude-0/s/999399459739/scratchpad/dostawcze-przed /home/user/SpinalTap/.claude/worktrees/dostawcze; do cd $d; pnpm exec vitest run packages/sim/test/traffic-order.test.ts packages/sim/test/traffic-deptak.test.ts --reporter=json --outputFile=/tmp/claude-0/s/999399459739/scratchpad/dostawcze-j.json >/dev/null 2>&1; echo "== $d"; python3 -I -c "
import json
for f in json.load(open('/tmp/claude-0/s/999399459739/scratchpad/dostawcze-j.json'))['testResults']:
  print(f['name'].split('/')[-1], round((f['endTime']-f['startTime'])/1000,1), [(a['title'][:30], round((a.get('duration') or 0)/1000,1), a['status']) for a in f['assertionResults'] if (a.get('duration') or 0)>2000])"; done
cat /proc/loadavg
