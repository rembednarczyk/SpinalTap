cd /home/user/SpinalTap/.claude/worktrees/radiowoz2; T=packages/sim/test; Z=packages/sim/src
d(){ /home/user/bin/seki-heavy timeout 600 pnpm dowod $T/$1 --files $2 --base 50db27cc8 2>&1 | grep -E "^z |dowód|^dowod|błąd|Error" | cut -c1-220; }
d police-stood.test.ts $Z/systems/traffic-siren.ts
d police-unit-golden.test.ts $Z/systems/police-stages.ts
