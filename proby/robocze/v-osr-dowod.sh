S=/tmp/claude-0/s/999399459739/scratchpad
for v in main wt; do cd $S/v-osr-$v; timeout 400 pnpm exec vitest run packages/engine/test/{roll-cut,roll-arms,cover-turned,full-motion-cuts,cover-boots,cover-clips}.test.ts > $S/v-osr-dowod-$v.log 2>&1; echo "exit $?" >> $S/v-osr-dowod-$v.log; done
