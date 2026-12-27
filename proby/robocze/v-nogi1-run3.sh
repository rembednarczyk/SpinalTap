S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-nogi1
for v in src srcmain; do rm -f $S/v-nogi1d-$v.txt; VP_OUT=$S/v-nogi1d-$v.txt VITEST_MAX_WORKERS=2 timeout 400 pnpm exec vitest run packages/engine/test/vp-$v/d.test.ts > $S/v-nogi1d-$v.log 2>&1; done
