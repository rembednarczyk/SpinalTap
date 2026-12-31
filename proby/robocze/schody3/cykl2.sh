#!/bin/bash
# jeden cykl: wypiek terenu, testy, skan, chodzenie
cd /home/user/SpinalTap/.claude/worktrees/schody3; export VITEST_MAX_WORKERS=2
/home/user/bin/seki-heavy timeout 800 pnpm map:bake:terrain > /tmp/claude-0/s/999399459739/scratchpad/schody3/bake1.log 2>&1
rm -f /tmp/claude-0/s/999399459739/scratchpad/schody3/t1.done /tmp/claude-0/s/999399459739/scratchpad/schody3/walk1/walk1.json
/home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/step-bands.test.ts packages/sim/test/step-landings.test.ts packages/sim/test/castle-stairs.test.ts packages/sim/test/flight-ramps.test.ts tools/osm-import/test/props-steps.test.ts > /tmp/claude-0/s/999399459739/scratchpad/schody3/t1.log 2>&1
GLITCH_BASELINE=accept /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run tools/glitch-scan/test/glitch-scan.test.ts -t "steps-|walk-blocked" > /tmp/claude-0/s/999399459739/scratchpad/schody3/scan1.log 2>&1
timeout 900 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/schody3/walk1.ts --out /tmp/claude-0/s/999399459739/scratchpad/schody3/walk1 >> /tmp/claude-0/s/999399459739/scratchpad/schody3/scan1.log 2>&1
timeout 600 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/schody3/st.ts --out /tmp/claude-0/s/999399459739/scratchpad/schody3/st >> /tmp/claude-0/s/999399459739/scratchpad/schody3/scan1.log 2>&1

touch /tmp/claude-0/s/999399459739/scratchpad/schody3/t1.done
