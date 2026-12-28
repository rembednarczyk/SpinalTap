S=/tmp/claude-0/s/999399459739/scratchpad
cp $S/v-tulow3/zz-v3-stany.test.ts $S/$1/packages/engine/test/
cd $S/$1; OUT=$S/v-tulow3/stany-$1.json VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/zz-v3-stany.test.ts 2>&1 | grep -v "^BJS\|^$" | tail -25; echo KONIEC
