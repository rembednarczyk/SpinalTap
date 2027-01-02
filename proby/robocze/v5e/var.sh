#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; T=packages/engine/test/zz-v5h.test.ts; L=packages/engine/src/renderer/clips
run(){ V_NAME=$1 V_OUT=$S/v5e/var.txt timeout 120 pnpm exec vitest run $T 2>&1 | grep -E "Error|failed" ; }
cd $S/v5e-base; cp $S/v5e/zz-v5h.test.ts $T; run main
cd $S/v5e-wt; cp $S/v5e/zz-v5h.test.ts $T; run HEAD
sed -i 's|rest: (clamp01(crouch) \* (1 - tread)) / (1 - low)|rest: 0|' $L/leg-pose.ts; run rest0; git checkout -q HEAD -- packages/engine/src
git checkout -q dda9c0a7b -- packages/engine/src; run runda2; git checkout -q HEAD -- packages/engine/src
echo gotowe >> $S/v5e/var.txt
