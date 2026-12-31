S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for w in main obsada; do D=$S/v-obs-main; [ $w = obsada ] && D=$S/v-obsada; cd $D
WHO=kaito,mei,ume,ganger,mori,hina,seki MODE=plain OUT=$S/v-obs-plain-$w.json $S/v-obs-moje.sh timeout 700 pnpm exec vitest run packages/engine/test/zz-v-obs-cmp.test.ts 2>&1 | tail -6
WHO=hina,seki MODE=full OUT=$S/v-obs-full-$w.json $S/v-obs-moje.sh timeout 400 pnpm exec vitest run packages/engine/test/zz-v-obs-cmp.test.ts 2>&1 | tail -6; done; echo DONE
