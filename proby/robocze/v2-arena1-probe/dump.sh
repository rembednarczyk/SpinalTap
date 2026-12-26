set -u
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v2-arena1-wt; export DUMP=$S/v2-arena1-probe/dump.txt; rm -f $DUMP
pnpm exec vitest run packages/app/test/v-opts.test.ts 2>&1 | grep -E "adresow|Tests|Error"
TAG=po pnpm exec vitest run packages/app/test/v-dump.test.ts 2>&1 | grep -E "Tests|Error"
mv packages/app/test/v-opts.test.ts $S/v2-arena1-probe/
git checkout -q f088d51785d179aa2e29437e6c607607ddd6f7a6 -- packages/app/src
rm -f packages/app/src/world-view.ts packages/app/src/game-renderer.ts packages/app/src/presenters/time-of-day.ts
TAG=przed pnpm exec vitest run packages/app/test/v-dump.test.ts 2>&1 | grep -E "Tests|Error"
TAG=przed2 pnpm exec vitest run packages/app/test/v-dump.test.ts 2>&1 | grep -E "Tests|Error"
echo "testy autora na src z bazy:"; pnpm exec vitest run packages/app/test/world-calls-session.test.ts packages/app/test/boot.test.ts 2>&1 | grep -E "Tests|Error|FAIL"
git checkout -q HEAD -- packages/app/src; rm packages/app/test/v-dump.test.ts; git status --short
cat $DUMP
