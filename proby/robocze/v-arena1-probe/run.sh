cd /tmp/claude-0/s/999399459739/scratchpad/v-arena1-wt
for n in 1 2; do OUT=/tmp/claude-0/s/999399459739/scratchpad/v-arena1-probe/out$n.txt timeout 400 node_modules/.bin/vitest run --config /tmp/claude-0/s/999399459739/scratchpad/v-arena1-probe/v.config.ts; done
