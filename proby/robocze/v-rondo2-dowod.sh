S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rondo2; P=packages/sim/src; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
d(){ timeout 280 /home/user/bin/seki-heavy timeout 240 pnpm dowod packages/sim/test/$1.test.ts --files "$2" --base origin/main --out $S/v-rondo2-dowod-$1 > $S/v-rondo2-dowod-$1.log 2>&1; echo "$1 $?" >> $S/v-rondo2-dowod.txt; }
rm -f $S/v-rondo2-dowod.txt
d traffic-round-drive $P/systems/traffic-yield.ts,$P/systems/traffic-bodies.ts
d traffic-rounds $P/systems/traffic-yield.ts,$P/systems/traffic-bodies.ts
d traffic-landing-behind $P/systems/traffic-spawn.ts,$P/systems/traffic-drive.ts
d trolley-stop-after-turn $P/systems/traffic-drive.ts
echo koniec >> $S/v-rondo2-dowod.txt
