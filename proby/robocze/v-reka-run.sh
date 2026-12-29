S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-reka
export VITEST_MAX_WORKERS=2
r(){ /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/engine/test/v-reka-probe.test.ts 2>&1 | tail -5; }
export PROBE_CAST=goro,sabu,seki,tomo,ripperdoc,ume,kurosawa
PROBE_OUT=$S/v-reka-on.json r
PROBE_OFF=1 PROBE_OUT=$S/v-reka-off.json r
PROBE_LOOKS=$(seq -s, 1 40) PROBE_WAYS=again25 PROBE_OUT=$S/v-reka-looks.json r
PROBE_CAST=goro,sabu,seki,kurosawa,genzo,tetsu,koji,barman PROBE_DEEP=1 PROBE_WAYS=choke,late88,again25 PROBE_OUT=$S/v-reka-deep.json r
echo KONIEC
