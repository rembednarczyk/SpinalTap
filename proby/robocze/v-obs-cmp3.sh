S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; cd $S/v-obs-main
WHO=kaito,ume,seki,hina TRYB=full OUT=$S/v-obs-zepsute.json $S/v-obs-moje.sh timeout 700 pnpm exec vitest run packages/engine/test/zz-v-obs-cmp.test.ts 2>&1 | tail -6; echo DONE
