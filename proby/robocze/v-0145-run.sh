cd /tmp/claude-0/s/999399459739/scratchpad/v-0145-5a-wt
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
export V_WHO=seki V_FPS=60,30
V_OUT=../v-0145-nowe.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/v-0145-sonda.test.ts
V_WHO=uzbrojona,straznik V_FPS=60 V_OUT=../v-0145-nowe-b.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/v-0145-sonda.test.ts
echo KONIEC
