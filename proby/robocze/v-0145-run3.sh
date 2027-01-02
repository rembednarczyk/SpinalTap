S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-0145-5a-wt; export VITEST_MAX_WORKERS=2
while ! grep -q KONIEC $S/v-0145-run2.log; do sleep 3; done
test -f packages/engine/src/renderer/clips/kneel-stop.ts && git diff --quiet ed3ea2cfa -- packages/engine/src || { echo ZLE-ZRODLA; exit 1; }
V_OUT=$S/v-0145-krok-nowe.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/v-0145-krok.test.ts
git checkout -q 5498762c2 -- packages/engine/src
for f in $(git diff --name-only --diff-filter=A 5498762c2 ed3ea2cfa -- packages/engine/src); do rm -f $f; done
V_OUT=$S/v-0145-krok-main.json /home/user/bin/seki-heavy timeout 900 pnpm exec vitest run packages/engine/test/v-0145-krok.test.ts
git reset -q; git checkout -q ed3ea2cfa -- packages/engine/src; git reset -q
echo KROK-KONIEC
/home/user/bin/seki-heavy timeout 900 pnpm -s mutate $S/v-0145-mut.json --no-lock --out $S/v-0145-mut > $S/v-0145-mut.log 2>&1
echo KONIEC
