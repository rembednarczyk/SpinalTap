S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-obsada; OUT=$S/v-obs-koszt.txt $S/v-obs-moje.sh timeout 800 pnpm exec vitest run packages/engine/test/zz-v-obs-koszt.test.ts 2>&1 | tail -12
