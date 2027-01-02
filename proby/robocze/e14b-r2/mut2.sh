cd /home/user/SpinalTap/.claude/worktrees/e14b; export VITEST_MAX_WORKERS=2
while [ ! -s /tmp/claude-0/s/999399459739/scratchpad/e14b-r2/mutB.kod ]; do sleep 5; done
N3=$(python3 -c "
import json
a=set(open('/tmp/claude-0/s/999399459739/scratchpad/e14b-r2/names.txt').read().strip().split(','))
print(','.join(m['nazwa'] for m in json.load(open('docs/mutacje/adr0132-e14b.json'))['mutacje'] if m['nazwa'] not in a))")
/home/user/bin/seki-heavy timeout 1200 pnpm -s mutate docs/mutacje/adr0132-e14b.json --no-lock --only "$N3" --out /tmp/claude-0/s/999399459739/scratchpad/e14b-r2/mutC > /tmp/claude-0/s/999399459739/scratchpad/e14b-r2/mutC.log 2>&1; echo $? > /tmp/claude-0/s/999399459739/scratchpad/e14b-r2/mutC.kod
