S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad2-x; T=packages/sim/test; Z=packages/sim/src
d(){ t=$1; shift; pnpm dowod $T/$t --files "$@" --base 50db27cc8 2>&1 | grep -E "^z |^   |dowód|^dowod|błąd|Error" | cut -c1-260; }
d police-keep-line.test.ts $Z/systems/police-stages.ts
d police-comes-on.test.ts $Z/systems/police-unit-body.ts
d police-corner.test.ts $Z/world/police-driver.ts
d traffic-parked-bend.test.ts $Z/systems/traffic-player-cars.ts
d traffic-parked-bend-street.test.ts $Z/systems/traffic-player-cars.ts
d police-stood.test.ts $Z/systems/traffic-siren.ts
echo DOW KONIEC
