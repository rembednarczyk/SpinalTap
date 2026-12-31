#!/bin/bash
# raz.sh <worktree> <wynik> <zestaw> "<nazwy;>" [TR]
D=/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom; cd $1; T=zz-dom-$$; cp $D/zz-dom.test.ts.tr.ts packages/sim/test/$T.test.ts; rm -f $D/$2.jsonl
V_SET=$3 V_ONLY="$4" V_TR=$5 V_OUT=$D/$2.jsonl VITEST_MAX_WORKERS=1 timeout 600 pnpm exec vitest run packages/sim/test/$T.test.ts > $D/$2.log 2>&1; rm -f packages/sim/test/$T.test.ts
