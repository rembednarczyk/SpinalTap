#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/kucanie
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run $(ls packages/engine/test/{fists-stance,stance-*,leg-clips,crouch-*,planted*,roll-*,landing*}.test.ts 2>/dev/null) > /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/testy3.log 2>&1; echo KONIEC $? >> /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/testy3.log
