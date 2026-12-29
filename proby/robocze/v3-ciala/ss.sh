S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=1; rm -f $S/v3-ciala/s-*.txt
for w in po baza; do cd $S/v3-ciala-$w; V3_O=$S/v3-ciala/s-$w.txt timeout 300 pnpm exec vitest run packages/engine/test/v3-s.test.ts | grep -E "passed|failed|Error"; done; echo KONIEC
