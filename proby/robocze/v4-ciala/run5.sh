cd /tmp/claude-0/s/999399459739/scratchpad/v4-ciala/wt
export VITEST_MAX_WORKERS=2; rm -f ../e.txt ../e-baza.txt
OUT=$PWD/../e.txt pnpm exec vitest run packages/engine/test/v4-b.test.ts > ../e.log 2>&1
git checkout -q 5243463bf -- packages/engine/src
git show b423dfae0:packages/engine/src/renderer/clips/lying-lift.ts > packages/engine/src/renderer/clips/lying-lift.ts
git show b423dfae0:packages/engine/src/renderer/clips/lying-lift.generated.ts > packages/engine/src/renderer/clips/lying-lift.generated.ts
OUT=$PWD/../e-baza.txt pnpm exec vitest run packages/engine/test/v4-b.test.ts > ../e-baza.log 2>&1
git checkout -q HEAD -- packages/engine/src
(cd ../czyste && pnpm exec vitest run packages/engine/test/model-figure-grip.test.ts --reporter=verbose > ../grip.log 2>&1)
