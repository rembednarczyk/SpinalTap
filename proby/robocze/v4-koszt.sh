V=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1
for i in 1 2 3; do for v in main po; do cd $V/v4-$v; V4_OUT=$V/v4-koszt-$v.jsonl npx vitest run packages/engine/test/v4-bron.test.ts -t koszt >/dev/null 2>&1; done; done
