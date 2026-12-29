#!/bin/bash
# Dolna granica pokrycia: core, persistence i szybkie pliki sim (każdy kolejny plik może tylko dodać).
cd /home/user/SpinalTap/.claude/worktrees/czasy; D=/tmp/claude-0/s/999399459739/scratchpad/czasy
F=$(python3 -I -c "
import json
t=json.load(open('tools/test-time/data/file-times.json'))['files']
print(' '.join(p for p,ms in t.items() if p.startswith('packages/sim/') and ms<3000))")
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run --coverage --coverage.reportsDirectory=$D/covP packages/core/ packages/persistence/ $F > $D/progi.log 2>&1; echo exit $? >> $D/progi.log
