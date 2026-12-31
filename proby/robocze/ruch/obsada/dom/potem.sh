#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/dom; T=packages/engine/test
while kill -0 2031 2>/dev/null; do sleep 3; done
$D/v.sh $D/czerw.log $T/arm-clip.test.ts $T/arm-close.test.ts $T/lying-hands.test.ts $T/lying-jump.test.ts $T/death-hands-model.test.ts
