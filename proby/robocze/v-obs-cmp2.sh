S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; cd $S/v-obsada
WHO=kaito,mei,ume,ganger,mori,hina,nao,sachiko TRYB=plain OUT=$S/v-obs-plain-obsada.json $S/v-obs-moje.sh timeout 700 pnpm exec vitest run packages/engine/test/zz-v-obs-cmp.test.ts 2>&1 | tail -6; echo DONE
