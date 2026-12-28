#!/bin/bash
# vt.sh <pliki...>: krotkie wyniki
cd /tmp/claude-0/s/999399459739/scratchpad/tulow-dom/wt-main
VITEST_MAX_WORKERS=2 timeout ${T:-115} pnpm exec vitest run "$@" --silent 2>&1 | grep -v "^ *at \|^$\|^BJS\|^stdout\|⎯⎯⎯\| ❯ packages.*node_modules" | cut -c1-260 | head -${N:-90}
