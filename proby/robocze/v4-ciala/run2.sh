cd /tmp/claude-0/s/999399459739/scratchpad/v4-ciala/wt
export VITEST_MAX_WORKERS=2
OUT=$PWD/../spad.txt pnpm exec vitest run packages/sim/test/v4-spad.test.ts > ../spad.log 2>&1
OUT=$PWD/../b.txt pnpm exec vitest run packages/engine/test/v4-b.test.ts > ../b.log 2>&1
OUT=$PWD/../sciany.txt pnpm exec vitest run packages/engine/test/v4-sciany.test.ts > ../sciany.log 2>&1
LYING_LIFT=write pnpm exec vitest run packages/engine/test/lying-skin.test.ts -t "writes the lifts" > ../gen.log 2>&1
git diff packages/engine/src/renderer/clips/lying-lift.generated.ts > ../gen.diff
echo koniec > ../run2.done
