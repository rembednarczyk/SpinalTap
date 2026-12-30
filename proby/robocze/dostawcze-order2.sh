S=/tmp/claude-0/s/999399459739/scratchpad
for i in 1 2; do for d in /home/user/SpinalTap/.claude/worktrees/dostawcze $S/dostawcze-przed; do cd $d; timeout 150 pnpm exec vitest run packages/sim/test/traffic-order.test.ts --testTimeout=60000 --reporter=json --outputFile=$S/dostawcze-o.json >/dev/null 2>&1; echo "$(basename $d) load $(cut -d' ' -f1 /proc/loadavg) $(python3 -c "import json;print([(a['status'],round(a['duration'])) for t in json.load(open('$S/dostawcze-o.json'))['testResults'] for a in t['assertionResults']])")"; done; done
echo KONIEC
