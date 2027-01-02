#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; T="packages/engine/test/crouch-into.test.ts packages/engine/test/crouch-steps.test.ts packages/engine/test/crouch-turn.test.ts packages/engine/test/crouch-moves.test.ts"
cd $S/v5e-base; pnpm exec vitest run $T > $S/v5e/dow-base.log 2>&1; cd $S/v5e-wt; git checkout -q f5a5e6ea8 -- packages/engine/src; pnpm exec vitest run $T > $S/v5e/dow-wt.log 2>&1; echo ok > $S/v5e/dow.ok
