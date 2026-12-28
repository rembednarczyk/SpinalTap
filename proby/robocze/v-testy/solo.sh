#!/usr/bin/env bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-testy-wt
V=/tmp/claude-0/s/999399459739/scratchpad/v-testy
r(){ echo "== $1 :: $2"; VITEST_MAX_WORKERS=1 timeout 300 pnpm exec vitest run "$1" -t "$2" --reporter=verbose 2>&1 | grep -E "✓|×|AssertionError|Tests |TypeError|Error:" | cut -c1-260; }
A=packages/app/test/alchemia-market.test.ts; K="trade "
for k in sachiko kenta goro fumiko; do r $A "counters trade > $k"; done
r packages/sim/test/crowd.test.ts "a shot > leaves them calm"
r packages/sim/test/crowd.test.ts "a shot > 20 s later"
r packages/sim/test/w5-street-life.test.ts "keeps to his plan's place on the way, 200 s"
r packages/sim/test/w5-street-life.test.ts "passes under the footbridge and stands"
r packages/sim/test/w3-sabotage.test.ts "stands where it would have 50 s on"
r packages/sim/test/contract-variation.test.ts "stands there after three minutes"
r packages/sim/test/m4-contracts.test.ts "a save during the raid continues exactly"
r packages/sim/test/traffic-player-car.test.ts "stops behind her car left standing"
r packages/sim/test/determinism-cars.test.ts "ends the same twice"
r packages/sim/test/scene-models-parts.test.ts "lists no part that stands now"
r packages/app/test/alchemia-p2.test.ts "takes her from the store along"
r packages/app/test/vehicle-look-session.test.ts "keeps a street car's look when"
r packages/sim/test/traffic-wreck.test.ts "waits behind it in its lane"
r packages/sim/test/traffic-bodies-bend.test.ts "the whole minute"
r packages/sim/test/vehicle-carjack.test.ts "fast, much, and the blow is hers"
r packages/sim/test/baked-terrain.test.ts "the game over the moved table"
r packages/engine/test/model-kurosawa.test.ts "costs no more meshes"
r tools/glitch-scan/test/glitch-scan.test.ts "finds no new place of vehicle-skin-remnant"
r tools/glitch-scan/test/glitch-scan.test.ts "finds no new place of cable-low"
r tools/glitch-scan/test/glitch-scan.test.ts "finds no new place of paving-overlap-step"
