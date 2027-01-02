#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; T=packages/engine/test/zz-v5h.test.ts
for r in "wt HEAD" "r2 runda2"; do set -- $r; cd $S/v5e-$1; V_NAME=$2 V_OUT=$S/v5e/var2.txt pnpm exec vitest run $T 2>&1 | grep -E "Error|failed"; done
cd $S/v5e-r2; git checkout -q f5a5e6ea8 -- packages/engine/src; sed -i 's|rest: (clamp01(crouch) \* (1 - tread)) / (1 - low)|rest: 0|' packages/engine/src/renderer/clips/leg-pose.ts; V_NAME=HEAD-rest0 V_OUT=$S/v5e/var2.txt pnpm exec vitest run $T 2>&1 | grep -E "Error|failed"
echo gotowe >> $S/v5e/var2.txt
