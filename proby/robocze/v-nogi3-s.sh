S=/tmp/claude-0/s/999399459739/scratchpad; w=$1; D=$S/v-nogi3-$w
cp $S/v-nogi3-wt/packages/engine/test/stance-rig.ts $D/packages/engine/test/v-nogi3-rig.ts; cp $S/v-nogi3-start.test.ts $D/packages/engine/test/; rm -f $S/v-nogi3-$w-start.txt*
cd $D; V_OUT=$S/v-nogi3-$w-start.txt VITEST_MAX_WORKERS=1 timeout 600 pnpm exec vitest run packages/engine/test/v-nogi3-start.test.ts 2>&1 | grep -E "Tests|Error"
