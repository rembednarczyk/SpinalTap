#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/obsada; O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; export VITEST_MAX_WORKERS=2; i=0
for g in "stop-steps stop-cast full-motion full-motion-cuts full-motion-edges cloth-room" "dead-hands hands-over-ground knockdown knockout-pose motion-others model-figure-ume idle-hands-model" "skirt-under cloth-under cloth-wiring arm-clip-cloth model-rig upper-clips body-clips"; do i=$((i+1)); f=""; for t in $g; do [ -f packages/engine/test/$t.test.ts ] && f="$f packages/engine/test/$t.test.ts"; done
$O/sam.sh timeout 880 pnpm exec vitest run $f > $O/n$i.log 2>&1; echo "paczka $i kod $?"; grep -E "^ +(×|Tests|Test Files)|✗| FAIL " $O/n$i.log | cut -c1-150 | sort -u | head -14; done; echo GOTOWE
