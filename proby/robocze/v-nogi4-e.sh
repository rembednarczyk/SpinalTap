G=/tmp/claude-0/s/999399459739/scratchpad/v-nogi4-g2.sh
$G wt & $G main & wait
cd /tmp/claude-0/s/999399459739/scratchpad/v-nogi4-wt && timeout 800 pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-nogi4-mut.json --ref b4558a85c --no-lock --out /tmp/claude-0/s/999399459739/scratchpad/v-nogi4-mutout > /tmp/claude-0/s/999399459739/scratchpad/v-nogi4-mutate.txt 2>&1
