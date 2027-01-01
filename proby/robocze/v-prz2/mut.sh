S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
while ! grep -q SERIA-GOTOWE $S/v-prz2/seria.log; do sleep 5; done
cd $S/v-przewrot-po; /home/user/bin/seki-heavy timeout 850 pnpm mutate $S/v-prz2/mut.json --out $S/v-prz2/mut > $S/v-prz2/mut.log 2>&1
# wariant bez zmiany tułowia biegu
git show 4e50d2bc3:packages/engine/src/renderer/clips/upper-clips.ts > packages/engine/src/renderer/clips/upper-clips.ts
rm -f $S/v-prz2/arms-bezT.txt; FULL1=1 OUTP=$S/v-prz2/arms-bezT.txt /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/v-arms.test.ts 2>&1 | tail -n 4 > $S/v-prz2/bezT.log
/home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/engine/test/roll-landing.test.ts >> $S/v-prz2/bezT.log 2>&1
git checkout -- packages/engine/src/renderer/clips/upper-clips.ts; git status --short >> $S/v-prz2/bezT.log; echo MUT-GOTOWE >> $S/v-prz2/bezT.log
