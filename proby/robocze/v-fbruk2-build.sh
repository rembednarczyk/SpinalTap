set -e
S=/tmp/claude-0/s/999399459739/scratchpad; W=$S/v-fbruk2; cd $W
M=165fdeaf825eda33daeebf1be735be8abcb88975
timeout 600 pnpm --filter @seki/app exec vite build --outDir $S/v-fbruk2-po --emptyOutDir
git checkout $M -- packages/engine/src; rm -f packages/engine/src/npr/wet-pond.ts
git status --short | head
timeout 600 pnpm --filter @seki/app exec vite build --outDir $S/v-fbruk2-przed --emptyOutDir
git checkout HEAD -- packages/engine/src
git status --short | head; echo GOTOWE
