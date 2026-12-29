cd /tmp/claude-0/s/999399459739/scratchpad/v-kraw
export VITEST_MAX_WORKERS=2
D=packages/sim/src
timeout 900 pnpm dowod packages/sim/test/police-kerb-solids.test.ts --files $D/world/police-kerb.ts --base origin/main --out ../v-kraw-d1 > ../v-kraw-d1.log 2>&1
timeout 900 pnpm dowod packages/sim/test/police-turn-back.test.ts --files $D/world/police-driver.ts --base origin/main --out ../v-kraw-d2 > ../v-kraw-d2.log 2>&1
timeout 900 pnpm dowod packages/sim/test/police-solids.test.ts --files $D/systems/police-stages.ts --base origin/main --out ../v-kraw-d3 > ../v-kraw-d3.log 2>&1
echo koniec > ../v-kraw-dow.done
