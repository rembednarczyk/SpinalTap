#!/bin/bash
# testy.sh: testy z briefu po 12 plików
cd /home/user/SpinalTap/.claude/worktrees/obsada
O=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada; export VITEST_MAX_WORKERS=2
ls packages/engine/test | grep -E "^(arm-|lying-|vest-|hands-|dead-hands|motion-others|whole-figure|ume|model-|full-motion|death-hands|idle-hands).*test.ts$|clip.*test.ts$" | sed "s,^,packages/engine/test/," | xargs -n 12 echo > $O/t.lista
i=0; while read -r l; do i=$((i+1)); /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run $l > $O/t$i.log 2>&1; echo "paczka $i kod $?"; done < $O/t.lista; echo GOTOWE
