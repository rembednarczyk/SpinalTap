#!/bin/bash
# t.sh <name> <files...>: one vitest run, tests over 1 s listed
S=/tmp/claude-0/s/999399459739/scratchpad; n=$1; shift
cd /home/user/SpinalTap/.claude/worktrees/testy
VITEST_MAX_WORKERS=1 /home/user/bin/seki-heavy timeout 900 ${PRE:-} pnpm exec vitest run ${COV:+--coverage --coverage.thresholds.statements=0 --coverage.reportsDirectory=$S/testy/cov --coverage.reporter=json-summary} --reporter=json --outputFile=$S/testy/r-$n.json "$@" > $S/testy/r-$n.log 2>&1
echo "exit $? load $(cut -d' ' -f1 /proc/loadavg)"
python3 -I - $S/testy/r-$n.json <<'P'
import json,sys
d=json.load(open(sys.argv[1]))
print('tests',d['numPassedTests'],'pass',d['numFailedTests'],'fail')
for f in d['testResults']:
  print(f['name'].split('/testy/')[-1], round((f['endTime']-f['startTime'])/1000,1),'s', (f.get('message') or '')[:300])
  for t in f['assertionResults']:
    if (t.get('duration') or 0)>1000 or t['status']=='failed': print('  ',t['status'][0],round((t.get('duration') or 0)/1000,2),t['title'][:110], ('\n'+(t['failureMessages'] or [''])[0][:400]) if t['status']=='failed' else '')
P
