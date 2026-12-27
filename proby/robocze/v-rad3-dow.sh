S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad3-head; T=packages/sim/test; Z=packages/sim/src
d(){ t=$1; shift; echo "== $t"; pnpm dowod $T/$t --files "$@" --base origin/main 2>&1 | grep -E "^z |^bez|^   |dowód|^dowod|błąd|Error|wynik" | cut -c1-240; }
d police-comes-on.test.ts $Z/systems/police-unit-body.ts
d police-corner.test.ts $Z/world/police-driver.ts
d police-stood.test.ts $Z/systems/traffic-siren.ts
d traffic-parked-bend.test.ts $Z/systems/traffic-player-cars.ts
d traffic-parked-bend-street.test.ts $Z/systems/traffic-player-cars.ts,$Z/systems/traffic-yield.ts
d police-keep-line.test.ts $Z/systems/police-stages.ts
echo KONIEC
