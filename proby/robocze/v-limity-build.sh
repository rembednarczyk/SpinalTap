S=/tmp/claude-0/s/999399459739/scratchpad
for w in wt base; do (cd $S/v-limity-$w && pnpm build > $S/v-limity-build-$w.log 2>&1; tail -2 $S/v-limity-build-$w.log; du -sh packages/app/dist); done
