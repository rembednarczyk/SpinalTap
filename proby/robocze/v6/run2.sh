V=/tmp/claude-0/s/999399459739/scratchpad/v6
for N in "$@"; do for v in base head; do ( cd $V/$v; cp $V/$N.test.ts packages/sim/test/zz-v6-$N.test.ts; rm -f $V/$N-$v.txt; OUT=$V/$N-$v.txt timeout 850 pnpm exec vitest run packages/sim/test/zz-v6-$N.test.ts > $V/$N-$v.log 2>&1; echo "$N $v rc $?"; rm packages/sim/test/zz-v6-$N.test.ts ) & done; wait; done
