#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; cd /home/user/SpinalTap/.claude/worktrees/obsada; export VITEST_MAX_WORKERS=2
while ! grep -q N6 $S/s14.log; do sleep 5; done
$S/s9.sh
T=packages/engine/test
$S/sam.sh timeout 800 pnpm exec vitest run $T/{cloth-wiring,skirt-under,arm-clip-cloth,model-figure-ume,upper-fit,skin-under,skin-through,model-still-body,seated-walk,whole-figure}.test.ts > $S/t9.log 2>&1; echo "T9 $?"; echo GOTOWE
