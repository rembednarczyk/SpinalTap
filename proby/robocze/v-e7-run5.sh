S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-e7-w; export VITEST_MAX_WORKERS=2
git apply $S/0132-e7/dead-hands-wyjatek.patch; sed -i 's/ ? -0.035 : -0.015/ ? -0.015 : -0.015/' packages/engine/test/dead-hands.test.ts
timeout 200 pnpm exec vitest run packages/engine/test/dead-hands.test.ts -t "mori|ripperdoc" > $S/v-e7-dh2.log 2>&1; git checkout -q -- packages/engine/test/dead-hands.test.ts
timeout 700 node tools/dowod/src/mutate.ts $S/v-e7-r2-mut.json --out $S/v-e7-r2-mut > $S/v-e7-r2-mut.log 2>&1
echo KONIEC >> $S/v-e7-r2-mut.log
