#!/bin/bash
# v.sh <nazwa>: pomiar rundy 5; zmienne KTO STANY STRONY GDZIE FPS SEK UBR RECE. KOPIA=1: runda 4
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; cd /home/user/SpinalTap/.claude/worktrees/upadki; [ -n "$KOPIA" ] && cd $K/kopia
cp $K/_sonda-v.test.ts packages/engine/test/_sonda-v.test.ts
SONDA_OUT=$K/$1.json VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 840 pnpm exec vitest run packages/engine/test/_sonda-v.test.ts --testTimeout 800000 2>&1 | grep -E 'DBG|rror|passed|fail|Duration' | head -${GLOW:-8}
if [ -n "$KOPIA" ]; then rm -f /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/kopia/packages/engine/test/_sonda-v.test.ts; else rm -f /home/user/SpinalTap/.claude/worktrees/upadki/packages/engine/test/_sonda-v.test.ts; fi
echo GOTOWE $1
