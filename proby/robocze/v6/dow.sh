V=/tmp/claude-0/s/999399459739/scratchpad/v6; cd $V/head; P=packages/sim
pnpm dowod $P/test/police-parked-street.test.ts $P/test/police-parked-cars.test.ts $P/test/police-comes-on.test.ts --files $P/src/systems/police-stages.ts $P/src/systems/police-dispatch.ts $P/src/systems/police-unit-body.ts $P/src/world/police-kerb.ts --base dc875c8bb --out $V/dow1
pnpm dowod $P/test/traffic-standing-swing.test.ts --files $P/src/systems/traffic-yield.ts --base dc875c8bb --out $V/dow2
pnpm dowod $P/test/police-abandoned.test.ts --files $P/src/world/police-chase.ts $P/src/world/police-pursuit.ts $P/src/world/police-block.ts $P/src/systems/police-dispatch.ts --base dc875c8bb --out $V/dow3
echo KONIEC
