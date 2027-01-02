#!/bin/bash
# dbg.sh kto strona klatki: etapy pozy klatka po klatce
cd /home/user/SpinalTap/.claude/worktrees/upadki; K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; rm -f $K/dbg.txt
sed "s#const s = armScene();#const s = armScene(); globalThis.DBG = (...a) => appendFileSync('$K/dbg.txt', a.join(' ') + '\\\\n');#" $K/_sonda-d.test.ts > packages/engine/test/_sonda-e.test.ts
SONDA_OUT=$K/qe.txt STRONY=$2 KTO=$1 KL=$3 KROK=2 VITEST_MAX_WORKERS=2 timeout 300 pnpm exec vitest run packages/engine/test/_sonda-e.test.ts --testTimeout 600000 2>&1 | grep -E "rror|failed";  rm packages/engine/test/_sonda-e.test.ts
