S=/tmp/claude-0/s/999399459739/scratchpad; w=$1; h=$2; D=$S/v-nogi3-$w
cp $S/v-nogi3-wt/packages/engine/test/stance-rig.ts $D/packages/engine/test/v-nogi3-rig.ts; cp $S/v-nogi3-znow.test.ts $D/packages/engine/test/; rm -f $S/v-nogi3-$w-$h.znow
cd $D; V_HELD=$h V_OUT=$S/v-nogi3-$w-$h.znow VITEST_MAX_WORKERS=1 NODE_OPTIONS=--max-old-space-size=5000 timeout 580 pnpm exec vitest run packages/engine/test/v-nogi3-znow.test.ts 2>&1 | grep -E "Tests|Error:"
