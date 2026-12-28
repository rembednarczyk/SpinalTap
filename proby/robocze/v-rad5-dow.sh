S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad5-head
P=packages/sim
pnpm dowod $P/test/police-parked-street.test.ts $P/test/police-parked-cars.test.ts --files $P/src/systems/police-stages.ts $P/src/systems/police-dispatch.ts $P/src/world/police-kerb.ts --base origin/main --out $S/v-rad5-dow1
pnpm dowod $P/test/traffic-standing-swing.test.ts --files $P/src/systems/traffic-yield.ts --base origin/main --out $S/v-rad5-dow2
pnpm dowod $P/test/police-abandoned.test.ts --files $P/src/world/police-chase.ts $P/src/world/police-pursuit.ts $P/src/world/police-block.ts $P/src/systems/police-dispatch.ts --base origin/main --out $S/v-rad5-dow3
echo KONIEC
