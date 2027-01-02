#!/bin/bash
export VITEST_MAX_WORKERS=2; cd /tmp/claude-0/s/999399459739/scratchpad/v5g-wt; L=packages/engine/src/renderer/clips
sed -i 's/\[\[60, 0\], \[60, 0.1\], \[59.5, 0.02\], \[50, 0\], \[90, 0\], \[120, 0\], \[144, 0\], \[30, 0.1\]\]/[[50, 0], [90, 0], [120, 0]]/' packages/engine/test/zz-v5k.test.ts
sed -i 's/(speed \* dt <= slows \* KNEELS.within || speed <= KNEELS.slow)/speed <= KNEELS.slow/' $L/cut-blow.ts; git diff --stat -- packages/engine/src > /tmp/claude-0/s/999399459739/scratchpad/v5g/przycz.txt
/home/user/bin/seki-heavy timeout 400 env V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5g/k-bez.txt pnpm exec vitest run packages/engine/test/zz-v5k.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5g/bez.log 2>&1
git checkout -q HEAD -- packages/engine/src
# czy skok bioder przy ruszaniu to treadCrouched
sed -i 's/goesOver(rig) || low <= 0 ? 0 : stands/0/' $L/body-pose.ts; git diff --stat -- packages/engine/src >> /tmp/claude-0/s/999399459739/scratchpad/v5g/przycz.txt
/home/user/bin/seki-heavy timeout 400 env V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v5g/l-bez.txt pnpm exec vitest run packages/engine/test/zz-v5l.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5g/bezl.log 2>&1
git checkout -q HEAD -- packages/engine/src; echo ok > /tmp/claude-0/s/999399459739/scratchpad/v5g/run6.ok
