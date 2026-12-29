#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/ruch
for p in seki:seki.vrm kaito:kaito.vrm ume:base-female.vrm mei:civilian.vrm mori:ripperdoc.vrm; do k=${p%%:*}; 
PORO_OUT=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/obsada-$k.json PORO_KTO=$([ $k = seki ] || echo $k) PORO_PLIK=${p##*:} VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts tmpobsada > /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/obsada-$k.log 2>&1; echo "$k $?" >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/obsada.wynik; done; echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/ruch/seki/obsada.wynik
