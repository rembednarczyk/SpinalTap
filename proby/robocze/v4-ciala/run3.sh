cd /tmp/claude-0/s/999399459739/scratchpad/v4-ciala/wt
export VITEST_MAX_WORKERS=2; rm -f ../spad.txt ../b.txt
OUT=$PWD/../spad.txt pnpm exec vitest run packages/sim/test/v4-spad.test.ts > ../spad.log 2>&1
OUT=$PWD/../b.txt pnpm exec vitest run packages/engine/test/v4-b.test.ts > ../b.log 2>&1
# baza: zrodla z origin/main
git checkout -q 5243463bf -- packages/engine/src packages/sim/src
git show b423dfae0:packages/engine/src/renderer/clips/lying-lift.ts > packages/engine/src/renderer/clips/lying-lift.ts
git show b423dfae0:packages/engine/src/renderer/clips/lying-lift.generated.ts > packages/engine/src/renderer/clips/lying-lift.generated.ts
rm -f ../skora-baza.txt ../b-baza.txt
OUT=$PWD/../b-baza.txt pnpm exec vitest run packages/engine/test/v4-b.test.ts > ../b-baza.log 2>&1
OUT=$PWD/../skora-baza.txt pnpm exec vitest run packages/engine/test/v4-skora.test.ts > ../skora-baza.log 2>&1
git checkout -q HEAD -- packages/engine/src packages/sim/src
echo k > ../run3.done
