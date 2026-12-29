S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-reka-mori; export VITEST_MAX_WORKERS=2 PROBE_CAST=mori,ripperdoc PROBE_WAYS=again25,twice90,choke,twice105 PROBE_DEEP=1
PROBE_OUT=$S/v-reka-mori-on.json /home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/engine/test/v-reka-probe.test.ts 2>&1 | tail -8
PROBE_OFF=1 PROBE_OUT=$S/v-reka-mori-off.json /home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/engine/test/v-reka-probe.test.ts 2>&1 | tail -8
echo KONIEC
