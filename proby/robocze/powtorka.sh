W=/home/user/SpinalTap/.claude/worktrees
t(){ cd $W/$1; shift; SEKI_CACHE=off SEKI_COVERAGE=off VITEST_MAX_WORKERS=1 timeout 400 node_modules/.bin/vitest run "$@" 2>&1 | grep -E "Tests |Test Files|FAIL|timed out|AssertionError" | cut -c1-200; }
echo narzedzia; t narzedzia-mut tools/code-health/test/god-measures.test.ts tools/test-related/test/select.test.ts
echo limit; t limit3m packages/engine/test/map-city.test.ts tools/code-health/test/god-measures.test.ts
echo hashe; t limit3m packages/sim/test/determinism.test.ts packages/sim/test/determinism-cars.test.ts packages/engine/test/ground-cut.test.ts packages/engine/test/map-ground-golden.test.ts
