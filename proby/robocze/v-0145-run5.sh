S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-0145-5a-wt; export VITEST_MAX_WORKERS=2
H="/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/v-0145-stoi.test.ts"
V_OUT=$S/v-0145-stoi-nowe.json $H
git checkout -q 5498762c2 -- packages/engine/src
for f in $(git diff --name-only --diff-filter=A 5498762c2 ed3ea2cfa -- packages/engine/src); do rm -f $f; done
V_OUT=$S/v-0145-stoi-main.json $H
/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/crouch-turn.test.ts packages/engine/test/crouch-moves.test.ts > $S/v-0145-dowod-main.log 2>&1
git reset -q; git checkout -q ed3ea2cfa -- packages/engine/src; git reset -q
/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/crouch-turn.test.ts packages/engine/test/crouch-moves.test.ts packages/engine/test/crouch-steps.test.ts packages/engine/test/crouch-parts.test.ts > $S/v-0145-dowod-nowe.log 2>&1
echo KONIEC
