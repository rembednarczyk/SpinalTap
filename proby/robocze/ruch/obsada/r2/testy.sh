#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/obsada; export VITEST_MAX_WORKERS=2
timeout 1500 pnpm exec vitest run packages/engine/test/{arm-,lying-,vest-,hands-,dead-hands,death-,motion-others,whole-figure,ume,model-,full-,skirt-,cast-moves,upper-,skin-,leg-,backpack,sheet-,rise-,character-,cloth-,garment-,knock,gait,crowd,roll,body-,start-clothes} packages/engine/test/{human,finger,spine,sole,two-hand} tools/code-health/test/god- > /tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/r2/testy.log 2>&1; echo "KOD $?" >> /tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/r2/testy.log
