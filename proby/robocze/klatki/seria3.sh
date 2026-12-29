#!/bin/bash
K=/tmp/claude-0/s/999399459739/scratchpad/klatki; cd /home/user/SpinalTap/.claude/worktrees/klatki; export VITEST_MAX_WORKERS=2
while ! grep -q KONIEC2 $K/seria2.log; do sleep 3; done
d() { n=$1; shift; timeout 900 pnpm dowod "$@" --base origin/main --out $K/dowod-$n > $K/dowod-$n.log 2>&1; echo "dowod $n $?"; }
d sim packages/sim/test/arrivals.test.ts --files packages/sim/src/presentation/arrivals.ts packages/sim/src/presentation/render-sync.ts
d tekstury packages/engine/test/preview-textures.test.ts --files packages/engine/src/babylon.ts packages/engine/src/renderer/model-bounds.ts packages/engine/src/renderer/model-bytes.ts
d meble packages/engine/test/sliced-bake.test.ts --files packages/engine/src/renderer/mapcity/sliced-bake.ts packages/engine/src/renderer/mapcity/prop-batch.ts
echo KONIEC3
