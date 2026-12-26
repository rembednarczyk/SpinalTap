#!/bin/bash
V=/tmp/claude-0/s/999399459739/scratchpad; cd $V/v4-fix; export VITEST_MAX_WORKERS=2
T="packages/engine/test"
npx vitest run $T/arm-jog.test.ts $T/arm-close.test.ts $T/arm-room.test.ts $T/arm-rest.test.ts $T/arm-flung.test.ts $T/characters.test.ts > $V/v4-fix-po.log 2>&1; echo "fix testy $?" >> $V/v4-run.log
V4_OUT=$V/v4-lok-fix.jsonl npx vitest run $T/v4-lokiec.test.ts > $V/v4-l-lok-fix.log 2>&1
git show a721d588d:packages/engine/src/renderer/arm-room.ts > /tmp/v4ar; git show a721d588d:packages/engine/src/renderer/character-animation.ts > /tmp/v4ca
cp packages/engine/src/renderer/arm-room.ts $V/v4-ar; cp packages/engine/src/renderer/character-animation.ts $V/v4-ca
cp /tmp/v4ar packages/engine/src/renderer/arm-room.ts; cp /tmp/v4ca packages/engine/src/renderer/character-animation.ts
npx vitest run $T/arm-jog.test.ts -t "slowing from a sprint" > $V/v4-fix-bez.log 2>&1; echo "bez poprawki $?" >> $V/v4-run.log
cp $V/v4-ar packages/engine/src/renderer/arm-room.ts; cp $V/v4-ca packages/engine/src/renderer/character-animation.ts
