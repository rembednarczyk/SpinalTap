cd /home/user/SpinalTap/.claude/worktrees/radiowoz2; T=packages/sim/test; Z=packages/sim/src
d(){ echo "== $1 $2"; timeout 280 pnpm dowod $T/$1 --files $2 --base origin/main 2>&1 | grep -E "^z |dowód|^dowod|błąd|Error|wynik" | cut -c1-240; }
d police-comes-on.test.ts $Z/systems/police-unit-body.ts
d police-corner.test.ts $Z/world/police-driver.ts
d police-stood.test.ts $Z/systems/traffic-siren.ts
d traffic-parked-bend.test.ts $Z/systems/traffic-player-cars.ts
d traffic-parked-bend-street.test.ts $Z/systems/traffic-player-cars.ts,$Z/systems/traffic-yield.ts
d police-keep-line.test.ts $Z/systems/police-stages.ts
