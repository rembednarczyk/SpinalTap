S=/tmp/claude-0/s/999399459739/scratchpad
for w in v-obs-main v-obsada; do cd $S/$w; MODE=plain OUT=$S/v-obs-dbg-$w.txt pnpm exec vitest run packages/engine/test/zz-v-obs-dbg.test.ts | tail -4; done
