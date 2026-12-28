cd /tmp/claude-0/s/999399459739/scratchpad/v-e4
for n in po przed; do V_FILE=/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-$n.vrm V_NAME=$n V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-e4-siad.txt timeout 200 pnpm exec vitest run packages/engine/test/v-e4-sonda3.test.ts -t siad --testTimeout=300000 2>&1 | grep -E "Tests|Error"; done
