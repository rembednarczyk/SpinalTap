V=/tmp/claude-0/s/999399459739/scratchpad/v6; S=/tmp/claude-0/s/999399459739/scratchpad
for N in "$@"; do for v in base head; do ( cd $V/$v; cp $S/r2rad-scene-tr.ts packages/sim/test/zz-v6$N-scene.ts; sed "s/zz-rad2-scene/zz-v6$N-scene/" $S/rad2-run.test.ts > packages/sim/test/zz-v6$N-run.test.ts
 rm -f $V/$N-$v.out; TR=${TR:+$V/$N-$v.tr} IN=$V/$N.in OUT=$V/$N-$v.out timeout 1700 pnpm exec vitest run packages/sim/test/zz-v6$N-run.test.ts > $V/$N-$v.log 2>&1; echo "$N $v rc $?"; rm packages/sim/test/zz-v6$N-* ) & done; wait; done
