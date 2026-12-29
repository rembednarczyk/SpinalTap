cd /tmp/claude-0/s/999399459739/scratchpad/v5-ciala/wt
while [ ! -f ../dowod.done ]; do sleep 3; done
export VITEST_MAX_WORKERS=2; rm -f ../skora.txt ../skora-baza.txt
H=/home/user/bin/seki-heavy
OUT=$PWD/../skora.txt $H timeout 600 pnpm exec vitest run packages/engine/test/v5-skora.test.ts > ../skora.log 2>&1
# nowe postacie: trzy wiersze usuniete, generator ma je odtworzyc
cp packages/engine/src/renderer/clips/lying-lift.generated.ts ../gen-przed.ts
sed -i -E '/^  (nobu|archivist|nao|genzo|kiku):/d' packages/engine/src/renderer/clips/lying-lift.generated.ts
LYING_LIFT=write $H timeout 600 pnpm exec vitest run packages/engine/test/lying-skin.test.ts -t "writes the lifts" > ../gen.log 2>&1
diff ../gen-przed.ts packages/engine/src/renderer/clips/lying-lift.generated.ts > ../gen.diff
git checkout -q HEAD -- packages/engine/src
git checkout -q 5243463bf -- packages/engine/src
git show HEAD:packages/engine/src/renderer/clips/lying-lift.ts > packages/engine/src/renderer/clips/lying-lift.ts
git show HEAD:packages/engine/src/renderer/clips/lying-lift.generated.ts > packages/engine/src/renderer/clips/lying-lift.generated.ts
OUT=$PWD/../skora-baza.txt $H timeout 600 pnpm exec vitest run packages/engine/test/v5-skora.test.ts > ../skora-baza.log 2>&1
git checkout -q HEAD -- packages/engine/src
git status --short > ../status.txt
echo k > ../skora.done
