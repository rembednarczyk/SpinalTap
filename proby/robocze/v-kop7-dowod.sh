S=/tmp/claude-0/s/999399459739/scratchpad; T="begun in the fall|takes its place|kicks"
for w in HEAD baza; do ( cd $S/v-kop7-$w; VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 800 node_modules/.bin/vitest run packages/engine/test/roll-landing.test.ts -t "begun in the fall" --reporter=verbose > $S/v-kop7-dowod-$w.log 2>&1 ) & done; wait; echo KONIEC-DOWOD
