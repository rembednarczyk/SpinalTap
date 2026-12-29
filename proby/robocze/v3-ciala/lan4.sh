#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/v3-ciala; R=packages/engine/src/renderer/clips; T=packages/engine/test
until [ -f $S/lan3.done ]; do sleep 3; done
cd /tmp/claude-0/s/999399459739/scratchpad/v3-ciala-po; export VITEST_MAX_WORKERS=2
pnpm mutate $S/mut.json --out $S/mut --timeout 300 > $S/mut.log 2>&1
pnpm dowod $T/death-feet.test.ts $T/death-legs-model.test.ts $T/death-hands-model.test.ts --files $R/death-clips.ts --base c41e27ac4 --out $S/d1 > $S/d1.log 2>&1
pnpm dowod $T/death-legs-model.test.ts $T/death-hands-model.test.ts --files $R/death-clips.ts $R/death-feet.ts --base c0aa163cb --out $S/d2 > $S/d2.log 2>&1
echo KONIEC > $S/lan4.done
