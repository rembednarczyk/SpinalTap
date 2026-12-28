cd /tmp/claude-0/s/999399459739/scratchpad/v-e4
V_FILE=/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm V_NAME=po V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-e4-siad.txt timeout 200 pnpm exec vitest run packages/engine/test/v-e4-sonda3.test.ts -t siad --testTimeout=300000 2>&1 | grep -E "Tests|Error"
cp packages/engine/test/whole-figure.glb /tmp/v-e4-keep.glb; cp /tmp/claude-0/s/999399459739/scratchpad/v-e4-przed.glb packages/engine/test/whole-figure.glb
timeout 200 pnpm exec vitest run packages/engine/test/whole-figure.test.ts --reporter=verbose 2>&1 | grep -E "Tests| ✓ | × " 
git checkout -- packages/engine/test/whole-figure.glb
