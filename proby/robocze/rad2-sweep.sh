S=/tmp/claude-0/s/999399459739/scratchpad
for v in "$@"; do export V=$v; n=$(echo $v | tr , _)
cd $S/rad2-po; VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/sim/test/police-{stop-short,round-lane,round-parked,round-wreck,crew-held,crew-doors}.test.ts > $S/rad2-sw-$n.log 2>&1
bash $S/rad2.sh $S/rad2-po $S/rad2-c.in $S/rad2-sw-$n.out; done; echo KONIEC
