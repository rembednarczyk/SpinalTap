#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/schody3; export VITEST_MAX_WORKERS=2; D=/tmp/claude-0/s/999399459739/scratchpad/schody3
until grep -q koniec $D/po.stan; do sleep 5; done
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/engine/test/steps-norm.test.ts packages/engine/test/steps-run.test.ts packages/engine/test/map-ground-golden.test.ts packages/engine/test/cell-ground.test.ts packages/engine/test/terrain-fine.test.ts packages/engine/test/steps-map-edge.test.ts packages/engine/test/terrain-edges.test.ts packages/engine/test/ground-colour.test.ts packages/sim/test/terrain-tiles.test.ts packages/sim/test/chunk-terrain.test.ts packages/sim/test/barriers.test.ts packages/sim/test/baked-terrain.test.ts tools/glitch-scan/test/steps-ground.test.ts tools/osm-import/test/labels.test.ts > $D/t2.log 2>&1; echo "t2 $?" > $D/zl.stan
F=$(ls packages/sim/test/determinism.test.ts packages/sim/test/*traffic-golden*.test.ts packages/sim/test/*police-unit-golden*.test.ts 2>/dev/null)
/home/user/bin/seki-heavy timeout 880 pnpm exec vitest run $F > $D/zl.log 2>&1; echo "zlote $?" >> $D/zl.stan; echo koniec >> $D/zl.stan
