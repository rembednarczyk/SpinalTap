cd /tmp/claude-0/s/999399459739/scratchpad/v-przewrot-po
export VITEST_MAX_WORKERS=2
E=packages/engine/src/renderer; B=4e50d2bc3
/home/user/bin/seki-heavy timeout 900 pnpm dowod packages/sim/test/takedown-roll.test.ts --files packages/sim/src/systems/takedown-system.ts --base $B --out $1/d2302 --no-lock
/home/user/bin/seki-heavy timeout 900 pnpm dowod packages/engine/test/roll-landing.test.ts --files $E/clips/air-clips.ts $E/clips/full-feet.ts $E/clips/full-lean.ts $E/clips/upper-clips.ts $E/clips/cut-blow.ts --base $B --out $1/d2303 --no-lock
/home/user/bin/seki-heavy timeout 900 pnpm dowod packages/engine/test/roll-blow.test.ts --files $E/clips/cut-blow.ts --base $B --out $1/d2301 --no-lock
/home/user/bin/seki-heavy timeout 900 pnpm dowod packages/engine/test/struck-cover.test.ts --files $E/ragdoll/ragdolls.ts $E/ragdoll/pose-rig.ts $E/character-views.ts --base $B --out $1/d2300 --no-lock
echo GOTOWE
