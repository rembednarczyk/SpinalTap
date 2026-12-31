#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; P=packages/engine/src/renderer; export VITEST_MAX_WORKERS=2
mv tools/animations/src/porownaj/zz-spod.run.ts $S/
$S/sam.sh bash -c "git show db032e9ba:$P/skirt-legs.ts > $P/skirt-legs.ts; git show db032e9ba:$P/clips/full-lean.ts > $P/clips/full-lean.ts; timeout 300 pnpm exec vitest run packages/engine/test/upper-fit.test.ts packages/engine/test/arm-clip-cloth.test.ts > $S/t17.log 2>&1; git show HEAD:$P/skirt-legs.ts > $P/skirt-legs.ts; git show HEAD:$P/clips/full-lean.ts > $P/clips/full-lean.ts"
echo S17
