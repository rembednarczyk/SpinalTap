set -u
S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/v2-arena1-probe; cd $S/v2-arena1-wt; export DUMP=$P/dump.txt; rm -f $DUMP
TAG=po pnpm exec vitest run packages/app/test/v-dump.test.ts 2>&1 | grep -E "Tests|Error"
git checkout -q f088d51785d179aa2e29437e6c607607ddd6f7a6 -- packages/app/src
rm -f packages/app/src/world-view.ts packages/app/src/game-renderer.ts packages/app/src/presenters/time-of-day.ts
TAG=przed pnpm exec vitest run packages/app/test/v-dump.test.ts 2>&1 | grep -E "Tests|Error"
git checkout -q HEAD -- packages/app/src; mv packages/app/test/v-dump.test.ts $P/; git status --short
cat $DUMP
for i in 1 2; do MODES=min,boot OUT=$P/out$i.json timeout 200 node_modules/.bin/vitest run --config $P/v.config.mts 2>&1 | grep -E "Tests|Error"; done
timeout 500 pnpm mutate $S/v2-arena1-mut.json 2>&1 | tail -60
