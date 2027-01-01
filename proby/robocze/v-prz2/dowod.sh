S=/tmp/claude-0/s/999399459739/scratchpad
cd $S/v-przewrot-po
export VITEST_MAX_WORKERS=2
E=packages/engine/src/renderer; B=4e50d2bc3; O=$S/v-prz2
d(){ n=$1; t=$2; shift 2; /home/user/bin/seki-heavy timeout 800 pnpm dowod $t --files "$@" --base $B --out $O/$n --no-lock; }
d d2303 packages/engine/test/roll-landing.test.ts $E/clips/air-clips.ts $E/clips/full-feet.ts $E/clips/full-lean.ts $E/clips/upper-clips.ts $E/clips/cut-blow.ts
d d2302 packages/sim/test/takedown-roll.test.ts packages/sim/src/systems/takedown-system.ts
d d2301 packages/engine/test/roll-blow.test.ts $E/clips/cut-blow.ts
d d2300 packages/engine/test/struck-cover.test.ts $E/ragdoll/ragdolls.ts $E/ragdoll/pose-rig.ts $E/character-views.ts
echo GOTOWE
