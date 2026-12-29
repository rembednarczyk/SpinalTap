V=/tmp/claude-0/s/999399459739/scratchpad/v3-ciala; cd /tmp/claude-0/s/999399459739/scratchpad/v3-ciala-po; export VITEST_MAX_WORKERS=1; rm -f $V/mm-palce.jsonl
for m in palce rece skip; do [ $m = head ] || python3 -I $V/mm.py $m; V3_O=$V/mm-$m.jsonl timeout 220 pnpm exec vitest run packages/engine/test/v3-m.test.ts | grep -E "passed|failed|Error"; git checkout -q -- packages/engine/src; done
